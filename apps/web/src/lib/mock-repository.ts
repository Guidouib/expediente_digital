// Repositorio en memoria que replica la semántica de los filtros (Strategy) del backend.
import { esCodigoCompleto, normalizarCodigo } from './codigo';
import { ESTADOS } from './constants';
import { EXPEDIENTES_MOCK } from './mock-data';
import { derivarNotificaciones, type Notificacion } from './notificaciones';
import type {
  CriteriosBusqueda,
  Estadisticas,
  ExpedienteDetalle,
  ExpedienteResumen,
  OrdenBusqueda,
  Paginado,
  Reporte,
} from './types';
import { esperar } from './utils';

const PAGE_SIZE = 6;

type Filtro = (e: ExpedienteDetalle, c: CriteriosBusqueda) => boolean;

const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const FILTROS: Filtro[] = [
  (e, { codigo }) => {
    if (!codigo) return true;
    const c = normalizarCodigo(codigo);
    return esCodigoCompleto(c) ? e.codigo === c : e.codigo.includes(c);
  },
  (e, { documento }) => !documento || e.partes.some((p) => p.numeroDocumento === documento),
  (e, { anio }) => !anio || e.anio === anio,
  (e, { especialidad }) => !especialidad || e.especialidad === especialidad,
  (e, { estado }) => !estado || e.estado === estado,
  (e, { organo }) => !organo || sinTildes(e.organoJurisdiccional).includes(sinTildes(organo)),
  (e, { q }) => {
    if (!q || q.trim().length < 2) return true;
    const t = sinTildes(q.trim());
    return [e.materia, e.sumilla ?? '', e.organoJurisdiccional, ...e.partes.map((p) => p.nombreCompleto)].some((campo) =>
      sinTildes(campo).includes(t),
    );
  },
];

const ultimoMovimiento = (e: ExpedienteDetalle) => e.ultimaActuacion?.fecha ?? e.fechaInicio;

/** Mismos criterios de orden que el backend (ORDEN_PRISMA). */
const ORDEN: Record<OrdenBusqueda, (a: ExpedienteDetalle, b: ExpedienteDetalle) => number> = {
  recientes: (a, b) => b.fechaInicio.localeCompare(a.fechaInicio) || a.codigo.localeCompare(b.codigo),
  antiguos: (a, b) => a.fechaInicio.localeCompare(b.fechaInicio) || a.codigo.localeCompare(b.codigo),
  movimiento: (a, b) => ultimoMovimiento(b).localeCompare(ultimoMovimiento(a)),
  codigo: (a, b) => a.codigo.localeCompare(b.codigo),
};

function aResumen(e: ExpedienteDetalle): ExpedienteResumen {
  const { id, codigo, anio, especialidad, materia, organoJurisdiccional, estado, etapaActual, fechaInicio, totalActuaciones, ultimaActuacion, partesPrincipales } = e;
  return { id, codigo, anio, especialidad, materia, organoJurisdiccional, estado, etapaActual, fechaInicio, totalActuaciones, ultimaActuacion, partesPrincipales };
}

/** Latencia simulada para que los estados de carga sean visibles. */
const latencia = () => 450 + Math.random() * 500;

export async function mockBuscar(c: CriteriosBusqueda, signal?: AbortSignal): Promise<Paginado<ExpedienteResumen>> {
  await esperar(latencia(), signal);
  const filtrados = EXPEDIENTES_MOCK.filter((e) => FILTROS.every((f) => f(e, c))).sort(ORDEN[c.orden ?? 'recientes']);
  const totalPages = Math.max(1, Math.ceil(filtrados.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, c.page ?? 1), totalPages);
  return {
    items: filtrados.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(aResumen),
    total: filtrados.length,
    page,
    pageSize: PAGE_SIZE,
    totalPages,
  };
}

export async function mockObtener(codigo: string): Promise<ExpedienteDetalle | null> {
  await esperar(latencia());
  return EXPEDIENTES_MOCK.find((e) => e.codigo === normalizarCodigo(codigo)) ?? null;
}

export async function mockEstadisticas(signal?: AbortSignal): Promise<Estadisticas> {
  await esperar(300, signal);
  const porEstado = Object.fromEntries(ESTADOS.map((s) => [s, EXPEDIENTES_MOCK.filter((e) => e.estado === s).length])) as Estadisticas['porEstado'];
  const organos = [...new Set(EXPEDIENTES_MOCK.map((e) => e.organoJurisdiccional))].sort((a, b) => a.localeCompare(b, 'es'));
  return { total: EXPEDIENTES_MOCK.length, porEstado, organos };
}

export async function mockNotificaciones(signal?: AbortSignal): Promise<Notificacion[]> {
  await esperar(250, signal);
  return derivarNotificaciones(EXPEDIENTES_MOCK);
}

/** Misma semántica que PrismaExpedienteQueryRepository.reporte(). */
export async function mockReporte(desde: string, hasta: string, signal?: AbortSignal): Promise<Reporte> {
  await esperar(350, signal);
  const enRango = (f: string) => f.slice(0, 10) >= desde && f.slice(0, 10) <= hasta;
  const vacio = () => Object.fromEntries(ESTADOS.map((e) => [e, 0])) as Reporte['porEstado'];
  const ingresados = EXPEDIENTES_MOCK.filter((e) => enRango(e.fechaInicio));

  const porEstado = vacio();
  for (const e of ingresados) porEstado[e.estado]++;

  const agrupar = <N extends string>(clave: (e: ExpedienteDetalle) => N) => {
    const mapa = new Map<N, Reporte['porEstado']>();
    for (const e of ingresados) {
      const c = mapa.get(clave(e)) ?? vacio();
      c[e.estado]++;
      mapa.set(clave(e), c);
    }
    return [...mapa.entries()]
      .map(([nombre, conteo]) => ({ nombre, total: Object.values(conteo).reduce((a, b) => a + b, 0), porEstado: conteo }))
      .sort((a, b) => b.total - a.total);
  };

  const meses = new Map<string, number>();
  for (const e of ingresados) meses.set(e.fechaInicio.slice(0, 7), (meses.get(e.fechaInicio.slice(0, 7)) ?? 0) + 1);

  const duraciones = EXPEDIENTES_MOCK.filter((e) => e.fechaConclusion && enRango(e.fechaConclusion)).map((e) =>
    Math.round((new Date(e.fechaConclusion!).getTime() - new Date(e.fechaInicio).getTime()) / 86_400_000),
  );

  return {
    desde,
    hasta,
    total: ingresados.length,
    porEstado,
    porOrgano: agrupar((e) => e.organoJurisdiccional),
    porEspecialidad: agrupar((e) => e.especialidad),
    ingresosPorMes: [...meses.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([mes, total]) => ({ mes, total })),
    resolucion: {
      concluidos: duraciones.length,
      promedioDias: duraciones.length ? Math.round(duraciones.reduce((a, b) => a + b, 0) / duraciones.length) : null,
      minimoDias: duraciones.length ? Math.min(...duraciones) : null,
      maximoDias: duraciones.length ? Math.max(...duraciones) : null,
    },
  };
}
