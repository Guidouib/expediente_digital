import { Prisma } from '@prisma/client';
import type {
  ExpedienteDetalleView,
  ExpedienteResumenView,
} from '../../application/ports/expediente-read.repository';
import type { Expediente } from '../../domain/expediente.aggregate';

// ───── Selects tipados para el lado Query (solo las columnas necesarias) ─────

const PARTES_PRINCIPALES = ['DEMANDANTE', 'DEMANDADO', 'AGRAVIADO', 'IMPUTADO'] as const;

/** Función (no constante) para que "ahora" se evalúe en cada consulta. */
export const resumenSelect = (ahora: Date) =>
  ({
  id: true,
  codigo: true,
  anio: true,
  especialidad: true,
  materia: true,
  organoJurisdiccional: true,
  estado: true,
  etapaActual: true,
  fechaInicio: true,
  partes: {
    where: { rol: { in: [...PARTES_PRINCIPALES] } },
    select: { rol: true, nombreCompleto: true },
    orderBy: { createdAt: 'asc' },
    take: 4,
  },
  actuaciones: {
    select: { fecha: true, titulo: true },
    where: { fecha: { lte: ahora } },
    orderBy: { fecha: 'desc' },
    take: 1,
  },
  _count: { select: { actuaciones: true } },
  }) satisfies Prisma.ExpedienteSelect;

export const DETALLE_INCLUDE = {
  partes: { orderBy: { createdAt: 'asc' } },
  actuaciones: { orderBy: { numero: 'asc' } },
  anexos: { orderBy: { createdAt: 'asc' } },
  _count: { select: { actuaciones: true } },
} satisfies Prisma.ExpedienteInclude;

type ResumenRow = Prisma.ExpedienteGetPayload<{ select: ReturnType<typeof resumenSelect> }>;
type DetalleRow = Prisma.ExpedienteGetPayload<{ include: typeof DETALLE_INCLUDE }>;

const iso = (d: Date): string => d.toISOString();
const isoFecha = (d: Date): string => d.toISOString().slice(0, 10);

export function toResumenView(row: ResumenRow): ExpedienteResumenView {
  const ultima = row.actuaciones[0];
  return {
    id: row.id,
    codigo: row.codigo,
    anio: row.anio,
    especialidad: row.especialidad,
    materia: row.materia,
    organoJurisdiccional: row.organoJurisdiccional,
    estado: row.estado,
    etapaActual: row.etapaActual,
    fechaInicio: isoFecha(row.fechaInicio),
    totalActuaciones: row._count.actuaciones,
    ultimaActuacion: ultima ? { fecha: iso(ultima.fecha), titulo: ultima.titulo } : null,
    partesPrincipales: row.partes,
  };
}

export function toDetalleView(row: DetalleRow, ahora: Date = new Date()): ExpedienteDetalleView {
  const pasadas = row.actuaciones.filter((a) => a.fecha <= ahora);
  const ultima = pasadas[pasadas.length - 1];
  return {
    id: row.id,
    codigo: row.codigo,
    anio: row.anio,
    especialidad: row.especialidad,
    materia: row.materia,
    organoJurisdiccional: row.organoJurisdiccional,
    estado: row.estado,
    etapaActual: row.etapaActual,
    fechaInicio: isoFecha(row.fechaInicio),
    totalActuaciones: row._count.actuaciones,
    ultimaActuacion: ultima ? { fecha: iso(ultima.fecha), titulo: ultima.titulo } : null,
    partesPrincipales: row.partes
      .filter((p) => (PARTES_PRINCIPALES as readonly string[]).includes(p.rol))
      .map((p) => ({ rol: p.rol, nombreCompleto: p.nombreCompleto })),
    sumilla: row.sumilla,
    juez: row.juez,
    secretario: row.secretario,
    fechaConclusion: row.fechaConclusion ? isoFecha(row.fechaConclusion) : null,
    montoPretension: row.montoPretension?.toNumber() ?? null,
    partes: row.partes.map((p) => ({
      id: p.id,
      rol: p.rol,
      tipoDocumento: p.tipoDocumento,
      numeroDocumento: p.numeroDocumento,
      nombreCompleto: p.nombreCompleto,
      abogado: p.abogado,
      domicilioProcesal: p.domicilioProcesal,
      casillaElectronica: p.casillaElectronica,
    })),
    actuaciones: row.actuaciones.map((a) => ({
      id: a.id,
      numero: a.numero,
      tipo: a.tipo,
      etapa: a.etapa,
      titulo: a.titulo,
      descripcion: a.descripcion,
      fecha: iso(a.fecha),
      folios: a.folios,
      esHito: a.esHito,
      usuarioRegistro: a.usuarioRegistro,
    })),
    anexos: row.anexos.map((x) => ({
      id: x.id,
      actuacionId: x.actuacionId,
      nombre: x.nombre,
      mimeType: x.mimeType,
      tamanoBytes: x.tamanoBytes,
      createdAt: iso(x.createdAt),
    })),
  };
}

// ───── Lado Command: agregado → modelo de persistencia ─────

export function toCreateInput(e: Expediente): Prisma.ExpedienteCreateInput {
  return {
    id: e.id,
    codigo: e.codigo.valor,
    anio: e.anio,
    especialidad: e.especialidad,
    materia: e.materia,
    sumilla: e.sumilla,
    organoJurisdiccional: e.organoJurisdiccional,
    juez: e.juez,
    secretario: e.secretario,
    estado: e.estado,
    etapaActual: e.etapaActual,
    fechaInicio: e.fechaInicio,
    fechaConclusion: e.fechaConclusion,
    montoPretension: e.montoPretension != null ? new Prisma.Decimal(e.montoPretension) : null,
    version: e.version,
    partes: {
      create: e.partes.map((p) => ({
        id: p.id,
        rol: p.rol,
        tipoDocumento: p.documento.tipo,
        numeroDocumento: p.documento.numero,
        nombreCompleto: p.nombreCompleto,
        abogado: p.abogado,
        domicilioProcesal: p.domicilioProcesal,
        casillaElectronica: p.casillaElectronica,
      })),
    },
    actuaciones: {
      create: e.actuaciones.map((a) => ({
        id: a.id,
        numero: a.numero,
        tipo: a.tipo,
        etapa: a.etapa,
        titulo: a.titulo,
        descripcion: a.descripcion,
        fecha: a.fecha,
        folios: a.folios,
        esHito: a.esHito,
        usuarioRegistro: a.usuarioRegistro,
      })),
    },
  };
}
