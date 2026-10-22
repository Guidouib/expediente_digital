import {
  AlertTriangle,
  Archive,
  Bell,
  CircleCheck,
  CalendarClock,
  FileSignature,
  FileText,
  Gavel,
  Stamp,
  type LucideIcon,
} from 'lucide-react';
import type {
  Especialidad,
  EstadoExpediente,
  EtapaProcesal,
  RolProcesal,
  TipoActuacion,
  TipoDocumento,
} from './types';

/**
 * Codificación semántica de estados (fondo pastel + texto oscuro + borde + icono):
 * verde = en trámite, ámbar = requiere atención, azul = concluido, rojo = archivado.
 */
export const ESTADO_META: Record<
  EstadoExpediente,
  { label: string; descripcion: string; icon: LucideIcon; badge: string; dot: string; texto: string; suave: string }
> = {
  EN_TRAMITE: {
    label: 'En trámite',
    descripcion: 'Procesos activos',
    icon: FileText,
    badge: 'bg-emerald-100 text-emerald-900 ring-emerald-300',
    dot: 'bg-emerald-500',
    texto: 'text-emerald-700',
    suave: 'bg-emerald-100 text-emerald-700',
  },
  OBSERVADO: {
    label: 'Observado',
    descripcion: 'Pendiente de subsanar',
    icon: AlertTriangle,
    badge: 'bg-amber-100 text-amber-900 ring-amber-300',
    dot: 'bg-amber-500',
    texto: 'text-amber-700',
    suave: 'bg-amber-100 text-amber-700',
  },
  CONCLUIDO: {
    label: 'Concluido',
    descripcion: 'Resuelto en sentencia',
    icon: CircleCheck,
    badge: 'bg-blue-100 text-blue-900 ring-blue-300',
    dot: 'bg-blue-500',
    texto: 'text-blue-700',
    suave: 'bg-blue-100 text-blue-700',
  },
  ARCHIVADO: {
    label: 'Archivado',
    descripcion: 'Cerrado sin trámite',
    icon: Archive,
    badge: 'bg-red-100 text-red-900 ring-red-300',
    dot: 'bg-red-500',
    texto: 'text-red-700',
    suave: 'bg-red-100 text-red-700',
  },
};

export const ESTADOS: EstadoExpediente[] = ['EN_TRAMITE', 'OBSERVADO', 'CONCLUIDO', 'ARCHIVADO'];

export const ESPECIALIDAD_LABEL: Record<Especialidad, string> = {
  CIVIL: 'Civil',
  PENAL: 'Penal',
  LABORAL: 'Laboral',
  FAMILIA: 'Familia',
  CONSTITUCIONAL: 'Constitucional',
  CONTENCIOSO_ADMINISTRATIVO: 'Contencioso administrativo',
};

export const ESPECIALIDADES = Object.keys(ESPECIALIDAD_LABEL) as Especialidad[];

export const ETAPAS: { id: EtapaProcesal; label: string; descripcion: string }[] = [
  { id: 'POSTULATORIA', label: 'Postulatoria', descripcion: 'Demanda, admisión y contestación' },
  { id: 'PROBATORIA', label: 'Probatoria', descripcion: 'Audiencias y actuación de pruebas' },
  { id: 'DECISORIA', label: 'Decisoria', descripcion: 'Alegatos y sentencia' },
  { id: 'IMPUGNATORIA', label: 'Impugnatoria', descripcion: 'Apelación ante la instancia superior' },
  { id: 'EJECUCION', label: 'Ejecución', descripcion: 'Cumplimiento de lo resuelto' },
];

export const ETAPA_INDEX: Record<EtapaProcesal, number> = Object.fromEntries(
  ETAPAS.map((e, i) => [e.id, i]),
) as Record<EtapaProcesal, number>;

/**
 * Tipo de actuación → color semántico.
 * tono: chip suave (visor) · badge: etiqueta pastel · nodo: círculo sólido de la cronología.
 * Ámbar = observación/alerta · índigo = resoluciones y sentencias · pizarra/verde/azul = trámite regular.
 */
export const TIPO_ACTUACION_META: Record<TipoActuacion, { label: string; icon: LucideIcon; tono: string; badge: string; nodo: string }> = {
  ESCRITO: {
    label: 'Escrito',
    icon: FileText,
    tono: 'bg-slate-100 text-slate-700 ring-slate-300',
    badge: 'border-slate-300 bg-slate-100 text-slate-800',
    nodo: 'bg-slate-800',
  },
  DECRETO: {
    label: 'Decreto',
    icon: Stamp,
    tono: 'bg-blue-100 text-blue-700 ring-blue-300',
    badge: 'border-blue-200 bg-blue-50 text-blue-900',
    nodo: 'bg-blue-600',
  },
  RESOLUCION: {
    label: 'Resolución',
    icon: FileSignature,
    tono: 'bg-indigo-100 text-indigo-700 ring-indigo-300',
    badge: 'border-indigo-300 bg-indigo-100 text-indigo-900',
    nodo: 'bg-indigo-600',
  },
  AUDIENCIA: {
    label: 'Audiencia',
    icon: CalendarClock,
    tono: 'bg-sky-100 text-sky-700 ring-sky-300',
    badge: 'border-sky-300 bg-sky-100 text-sky-900',
    nodo: 'bg-sky-600',
  },
  NOTIFICACION: {
    label: 'Notificación',
    icon: Bell,
    tono: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    nodo: 'bg-emerald-600',
  },
  SENTENCIA: {
    label: 'Sentencia',
    icon: Gavel,
    tono: 'bg-indigo-100 text-indigo-800 ring-indigo-300',
    badge: 'border-indigo-300 bg-indigo-100 text-indigo-900',
    nodo: 'bg-indigo-700',
  },
  OBSERVACION: {
    label: 'Observación',
    icon: AlertTriangle,
    tono: 'bg-amber-100 text-amber-700 ring-amber-300',
    badge: 'border-amber-300 bg-amber-100 text-amber-900',
    nodo: 'bg-amber-500',
  },
};

export const ROL_LABEL: Record<RolProcesal, string> = {
  DEMANDANTE: 'Demandante',
  DEMANDADO: 'Demandado',
  AGRAVIADO: 'Agraviado',
  IMPUTADO: 'Imputado',
  MINISTERIO_PUBLICO: 'Ministerio Público',
  TERCERO_LEGITIMADO: 'Tercero legitimado',
};

export const ROLES_ACTIVOS: RolProcesal[] = ['DEMANDANTE', 'AGRAVIADO', 'MINISTERIO_PUBLICO'];
export const ROLES_PASIVOS: RolProcesal[] = ['DEMANDADO', 'IMPUTADO'];

export const TIPO_DOCUMENTO_LABEL: Record<TipoDocumento, string> = {
  DNI: 'DNI',
  RUC: 'RUC',
  CE: 'Carné de extranjería',
  PASAPORTE: 'Pasaporte',
};
