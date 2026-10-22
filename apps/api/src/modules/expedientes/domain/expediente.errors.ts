import { ConflictError, NotFoundError } from '../../../shared/domain/errors';

export class ExpedienteDuplicadoError extends ConflictError {
  constructor(codigo: string) {
    super(`Ya existe un expediente registrado con el código ${codigo}.`);
  }
}

export class ExpedienteNoEncontradoError extends NotFoundError {
  constructor(codigo: string) {
    super(`No se encontró el expediente ${codigo}.`);
  }
}
