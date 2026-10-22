import type { Expediente } from './expediente.aggregate';
import type { CodigoExpediente } from './value-objects/codigo-expediente.vo';

export const EXPEDIENTE_REPOSITORY = Symbol('EXPEDIENTE_REPOSITORY');

/** Puerto de escritura (lado Command). Opera siempre sobre el agregado completo. */
export interface ExpedienteRepository {
  existeCodigo(codigo: CodigoExpediente): Promise<boolean>;
  /** Persiste el agregado y sus eventos pendientes (outbox) en una sola transacción. */
  insertar(expediente: Expediente): Promise<void>;
}
