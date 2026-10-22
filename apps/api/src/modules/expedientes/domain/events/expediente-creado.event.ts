import type { DomainEvent } from '../../../../shared/domain/aggregate-root';
import type { Especialidad } from '../expediente.types';

export class ExpedienteCreadoEvent implements DomainEvent {
  readonly nombre = 'expediente.creado';
  readonly ocurridoEn = new Date();

  constructor(
    readonly aggregateId: string,
    readonly codigo: string,
    readonly especialidad: Especialidad,
    readonly documentosPartes: string[],
  ) {}

  toPrimitives(): Record<string, unknown> {
    return {
      codigo: this.codigo,
      especialidad: this.especialidad,
      documentosPartes: this.documentosPartes,
    };
  }
}
