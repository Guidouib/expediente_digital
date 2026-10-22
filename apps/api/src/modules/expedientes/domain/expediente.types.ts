// Catálogos del dominio. Se declaran aquí (y no se importan de Prisma) para que el
// dominio no dependa de la infraestructura. Los valores coinciden con los enums de Prisma.

export const ESTADOS_EXPEDIENTE = ['EN_TRAMITE', 'CONCLUIDO', 'OBSERVADO', 'ARCHIVADO'] as const;
export type EstadoExpediente = (typeof ESTADOS_EXPEDIENTE)[number];

export const ESPECIALIDADES = [
  'CIVIL',
  'PENAL',
  'LABORAL',
  'FAMILIA',
  'CONSTITUCIONAL',
  'CONTENCIOSO_ADMINISTRATIVO',
] as const;
export type Especialidad = (typeof ESPECIALIDADES)[number];

export const ETAPAS_PROCESALES = [
  'POSTULATORIA',
  'PROBATORIA',
  'DECISORIA',
  'IMPUGNATORIA',
  'EJECUCION',
] as const;
export type EtapaProcesal = (typeof ETAPAS_PROCESALES)[number];

export const TIPOS_DOCUMENTO = ['DNI', 'RUC', 'CE', 'PASAPORTE'] as const;
export type TipoDocumento = (typeof TIPOS_DOCUMENTO)[number];

export const ROLES_PROCESALES = [
  'DEMANDANTE',
  'DEMANDADO',
  'AGRAVIADO',
  'IMPUTADO',
  'MINISTERIO_PUBLICO',
  'TERCERO_LEGITIMADO',
] as const;
export type RolProcesal = (typeof ROLES_PROCESALES)[number];

export const TIPOS_ACTUACION = [
  'ESCRITO',
  'DECRETO',
  'RESOLUCION',
  'AUDIENCIA',
  'NOTIFICACION',
  'SENTENCIA',
  'OBSERVACION',
] as const;
export type TipoActuacion = (typeof TIPOS_ACTUACION)[number];

export const ROLES_ACTIVOS: readonly RolProcesal[] = ['DEMANDANTE', 'AGRAVIADO', 'MINISTERIO_PUBLICO'];
export const ROLES_PASIVOS: readonly RolProcesal[] = ['DEMANDADO', 'IMPUTADO'];
