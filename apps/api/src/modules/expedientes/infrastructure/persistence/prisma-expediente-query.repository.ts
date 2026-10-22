import type { Prisma } from '@prisma/client';
import { Injectable } from '@nestjs/common';
import { paginar, type Paginacion, type Paginado } from '../../../../shared/application/paginado';
import { PrismaService } from '../../../../shared/prisma/prisma.service';
import type {
  ArchivoAnexoView,
  CriteriosBusqueda,
  EstadisticasView,
  ExpedienteDetalleView,
  ExpedienteReadRepository,
  ExpedienteResumenView,
  OrdenBusqueda,
  ReporteView,
} from '../../application/ports/expediente-read.repository';
import { ESTADOS_EXPEDIENTE, type EstadoExpediente } from '../../domain/expediente.types';
import { DETALLE_INCLUDE, resumenSelect, toDetalleView, toResumenView } from './expediente.mappers';
import { ExpedienteWhereBuilder } from './search/expediente-where.builder';

/**
 * Orden del listado. "movimiento" usa updatedAt: registrar una actuación actualiza el agregado
 * (version + updatedAt), así que refleja el último movimiento sin subconsultas.
 */
const ORDEN_PRISMA: Record<OrdenBusqueda, Prisma.ExpedienteOrderByWithRelationInput[]> = {
  recientes: [{ fechaInicio: 'desc' }, { codigo: 'asc' }],
  antiguos: [{ fechaInicio: 'asc' }, { codigo: 'asc' }],
  movimiento: [{ updatedAt: 'desc' }, { codigo: 'asc' }],
  codigo: [{ codigo: 'asc' }],
};

/** Adaptador de lectura: proyecciones con select mínimo, sin hidratar agregados. */
@Injectable()
export class PrismaExpedienteQueryRepository implements ExpedienteReadRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly whereBuilder: ExpedienteWhereBuilder,
  ) {}

  async buscar(criterios: CriteriosBusqueda, paginacion: Paginacion): Promise<Paginado<ExpedienteResumenView>> {
    const where = this.whereBuilder.construir(criterios);
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.expediente.count({ where }),
      this.prisma.expediente.findMany({
        where,
        select: resumenSelect(new Date()),
        orderBy: ORDEN_PRISMA[criterios.orden ?? 'recientes'],
        skip: (paginacion.page - 1) * paginacion.pageSize,
        take: paginacion.pageSize,
      }),
    ]);
    return paginar(rows.map(toResumenView), total, paginacion);
  }

  async obtenerDetalle(codigo: string): Promise<ExpedienteDetalleView | null> {
    const row = await this.prisma.expediente.findUnique({ where: { codigo }, include: DETALLE_INCLUDE });
    return row ? toDetalleView(row) : null;
  }

  async estadisticas(): Promise<EstadisticasView> {
    const [grupos, organos] = await Promise.all([
      this.prisma.expediente.groupBy({ by: ['estado'], _count: { _all: true } }),
      this.prisma.expediente.findMany({
        distinct: ['organoJurisdiccional'],
        select: { organoJurisdiccional: true },
        orderBy: { organoJurisdiccional: 'asc' },
      }),
    ]);
    const porEstado = Object.fromEntries(ESTADOS_EXPEDIENTE.map((e) => [e, 0])) as Record<EstadoExpediente, number>;
    for (const g of grupos) porEstado[g.estado] = g._count._all;
    return {
      total: Object.values(porEstado).reduce((a, b) => a + b, 0),
      porEstado,
      organos: organos.map((o) => o.organoJurisdiccional),
    };
  }

  async reporte(desde: Date, hasta: Date): Promise<ReporteView> {
    const where: Prisma.ExpedienteWhereInput = { fechaInicio: { gte: desde, lte: hasta } };
    const vacio = () => Object.fromEntries(ESTADOS_EXPEDIENTE.map((e) => [e, 0])) as Record<EstadoExpediente, number>;

    const [porEstadoRows, porOrganoRows, porEspecialidadRows, ingresos, resolucion] = await Promise.all([
      this.prisma.expediente.groupBy({ by: ['estado'], where, _count: { _all: true } }),
      this.prisma.expediente.groupBy({ by: ['organoJurisdiccional', 'estado'], where, _count: { _all: true } }),
      this.prisma.expediente.groupBy({ by: ['especialidad', 'estado'], where, _count: { _all: true } }),
      this.prisma.$queryRaw<{ mes: string; total: number }[]>`
        SELECT to_char(date_trunc('month', fecha_inicio), 'YYYY-MM') AS mes, COUNT(*)::int AS total
        FROM expedientes
        WHERE fecha_inicio BETWEEN ${desde} AND ${hasta}
        GROUP BY 1 ORDER BY 1`,
      // date - date en PostgreSQL devuelve días enteros.
      this.prisma.$queryRaw<{ concluidos: number; promedio: number | null; minimo: number | null; maximo: number | null }[]>`
        SELECT COUNT(*)::int AS concluidos,
               AVG(fecha_conclusion - fecha_inicio)::float AS promedio,
               MIN(fecha_conclusion - fecha_inicio)::int AS minimo,
               MAX(fecha_conclusion - fecha_inicio)::int AS maximo
        FROM expedientes
        WHERE fecha_conclusion BETWEEN ${desde} AND ${hasta}`,
    ]);

    const porEstado = vacio();
    for (const r of porEstadoRows) porEstado[r.estado] = r._count._all;

    const agrupar = <K extends string>(filas: { clave: K; estado: EstadoExpediente; n: number }[]) => {
      const mapa = new Map<K, Record<EstadoExpediente, number>>();
      for (const f of filas) {
        const conteo = mapa.get(f.clave) ?? vacio();
        conteo[f.estado] += f.n;
        mapa.set(f.clave, conteo);
      }
      return [...mapa.entries()]
        .map(([nombre, conteo]) => ({ nombre, total: Object.values(conteo).reduce((a, b) => a + b, 0), porEstado: conteo }))
        .sort((a, b) => b.total - a.total);
    };

    const r = resolucion[0];
    return {
      desde: desde.toISOString().slice(0, 10),
      hasta: hasta.toISOString().slice(0, 10),
      total: Object.values(porEstado).reduce((a, b) => a + b, 0),
      porEstado,
      porOrgano: agrupar(porOrganoRows.map((f) => ({ clave: f.organoJurisdiccional, estado: f.estado, n: f._count._all }))),
      porEspecialidad: agrupar(porEspecialidadRows.map((f) => ({ clave: f.especialidad, estado: f.estado, n: f._count._all }))),
      ingresosPorMes: ingresos,
      resolucion: {
        concluidos: r?.concluidos ?? 0,
        promedioDias: r?.promedio != null ? Math.round(r.promedio) : null,
        minimoDias: r?.minimo ?? null,
        maximoDias: r?.maximo ?? null,
      },
    };
  }

  obtenerArchivoAnexo(anexoId: string): Promise<ArchivoAnexoView | null> {
    return this.prisma.anexo.findUnique({
      where: { id: anexoId },
      select: { id: true, nombre: true, mimeType: true, tamanoBytes: true, storageKey: true },
    });
  }
}
