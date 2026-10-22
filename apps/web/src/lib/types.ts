// Contratos compartidos con la API (read models del backend).

export type EstadoExpediente = 'EN_TRAMITE' | 'CONCLUIDO' | 'OBSERVADO' | 'ARCHIVADO';
export type Especialidad =
  | 'CIVIL'
  | 'PENAL'
  | 'LABORAL'
  | 'FAMILIA'
  | 'CONSTITUCIONAL'
  | 'CONTENCIOSO_ADMINISTRATIVO';
export type EtapaProcesal = 'POSTULATORIA' | 'PROBATORIA' | 'DECISORIA' | 'IMPUGNATORIA' | 'EJECUCION';
export type TipoDocumento = 'DNI' | 'RUC' | 'CE' | 'PASAPORTE';
export type RolProcesal =
  | 'DEMANDANTE'
  | 'DEMANDADO'
  | 'AGRAVIADO'
  | 'IMPUTADO'
  | 'MINISTERIO_PUBLICO'
  | 'TERCERO_LEGITIMADO';
export type TipoActuacion =
  | 'ESCRITO'
  | 'DECRETO'
  | 'RESOLUCION'
  | 'AUDIENCIA'
  | 'NOTIFICACION'
  | 'SENTENCIA'
  | 'OBSERVACION';

export interface ExpedienteResumen {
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

export interface ParteProcesal {
  id: string;
  rol: RolProcesal;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombreCompleto: string;
  abogado: string | null;
  domicilioProcesal: string | null;
  casillaElectronica: string | null;
}

export interface Actuacion {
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

export interface Anexo {
  id: string;
  actuacionId: string | null;
  nombre: string;
  mimeType: string;
  tamanoBytes: number;
  createdAt: string;
}

export interface ExpedienteDetalle extends ExpedienteResumen {
  sumilla: string | null;
  juez: string | null;
  secretario: string | null;
  fechaConclusion: string | null;
  montoPretension: number | null;
  partes: ParteProcesal[];
  actuaciones: Actuacion[];
  anexos: Anexo[];
}

export interface Paginado<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface Estadisticas {
  total: number;
  porEstado: Record<EstadoExpediente, number>;
  organos: string[];
}

export type OrdenBusqueda = 'recientes' | 'antiguos' | 'movimiento' | 'codigo';

export interface CriteriosBusqueda {
  codigo?: string;
  documento?: string;
  anio?: number;
  especialidad?: Especialidad;
  estado?: EstadoExpediente;
  organo?: string;
  q?: string;
  orden?: OrdenBusqueda;
  page?: number;
}

export interface ConteoReporte<N extends string = string> {
  nombre: N;
  total: number;
  porEstado: Record<EstadoExpediente, number>;
}

export interface Reporte {
  desde: string;
  hasta: string;
  /** Expedientes ingresados (fecha de inicio) dentro del periodo. */
  total: number;
  porEstado: Record<EstadoExpediente, number>;
  porOrgano: ConteoReporte[];
  porEspecialidad: ConteoReporte<Especialidad>[];
  ingresosPorMes: { mes: string; total: number }[];
  /** Expedientes concluidos dentro del periodo y su duración en días. */
  resolucion: { concluidos: number; promedioDias: number | null; minimoDias: number | null; maximoDias: number | null };
}
