import type { Paginacion, Paginado } from '../../../../shared/application/paginado';
import type {
  Especialidad,
  EstadoExpediente,
  EtapaProcesal,
  RolProcesal,
  TipoActuacion,
  TipoDocumento,
} from '../../domain/expediente.types';

export const EXPEDIENTE_READ_REPOSITORY = Symbol('EXPEDIENTE_READ_REPOSITORY');

export const ORDENES_BUSQUEDA = ['recientes', 'antiguos', 'movimiento', 'codigo'] as const;
export type OrdenBusqueda = (typeof ORDENES_BUSQUEDA)[number];

/** Criterios de búsqueda (todos opcionales y combinables con AND). */
export interface CriteriosBusqueda {
  codigo?: string;
  documento?: string;
  anio?: number;
  especialidad?: Especialidad;
  estado?: EstadoExpediente;
  /** Órgano jurisdiccional (juzgado), coincidencia parcial. */
  organo?: string;
  texto?: string;
  /** No filtra: define el orden del listado. */
  orden?: OrdenBusqueda;
}

// ───── Read models (proyecciones planas, listas para serializar) ─────

export interface ExpedienteResumenView {
  id: string;
  codigo: string;
  anio: number;
  especialidad: Especialidad;
  materia: string;
  organoJurisdiccional: string;
  estado: EstadoExpediente;
  etapaActual: EtapaProcesal;
  fechaInicio: string;
  totalActuaciones: number;
  ultimaActuacion: { fecha: string; titulo: string } | null;
  partesPrincipales: { rol: RolProcesal; nombreCompleto: string }[];
}

export interface ParteView {
  id: string;
  rol: RolProcesal;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombreCompleto: string;
  abogado: string | null;
  domicilioProcesal: string | null;
  casillaElectronica: string | null;
}

export interface ActuacionView {
  id: string;
  numero: number;
  tipo: TipoActuacion;
  etapa: EtapaProcesal;
  titulo: string;
  descripcion: string;
  fecha: string;
  folios: number | null;
  esHito: boolean;
  usuarioRegistro: string | null;
}

export interface AnexoView {
  id: string;
  actuacionId: string | null;
  nombre: string;
  mimeType: string;
  tamanoBytes: number;
  createdAt: string;
}

export interface ExpedienteDetalleView extends ExpedienteResumenView {
  sumilla: string | null;
  juez: string | null;
  secretario: string | null;
  fechaConclusion: string | null;
  montoPretension: number | null;
  partes: ParteView[];
  actuaciones: ActuacionView[];
  anexos: AnexoView[];
}

/** Metadatos necesarios para servir el binario de un anexo. */
export interface ArchivoAnexoView {
  id: string;
  nombre: string;
  mimeType: string;
  tamanoBytes: number;
  storageKey: string;
}

export interface EstadisticasView {
  total: number;
  porEstado: Record<EstadoExpediente, number>;
  /** Juzgados con al menos un expediente, para el filtro de búsqueda. */
  organos: string[];
}

export interface ReporteView {
  desde: string;
  hasta: string;
  /** Expedientes ingresados (fecha de inicio) dentro del periodo. */
  total: number;
  porEstado: Record<EstadoExpediente, number>;
  porOrgano: { nombre: string; total: number; porEstado: Record<EstadoExpediente, number> }[];
  porEspecialidad: { nombre: Especialidad; total: number; porEstado: Record<EstadoExpediente, number> }[];
  /** Ingresos por mes (YYYY-MM). */
  ingresosPorMes: { mes: string; total: number }[];
  /** Expedientes concluidos dentro del periodo y su duración media en días. */
  resolucion: { concluidos: number; promedioDias: number | null; minimoDias: number | null; maximoDias: number | null };
}

/** Puerto de lectura (lado Query). No hidrata agregados. */
export interface ExpedienteReadRepository {
  buscar(criterios: CriteriosBusqueda, paginacion: Paginacion): Promise<Paginado<ExpedienteResumenView>>;
  obtenerDetalle(codigo: string): Promise<ExpedienteDetalleView | null>;
  estadisticas(): Promise<EstadisticasView>;
  reporte(desde: Date, hasta: Date): Promise<ReporteView>;
  obtenerArchivoAnexo(anexoId: string): Promise<ArchivoAnexoView | null>;
}
