import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import { ValidationError } from '../../../../shared/domain/errors';
import {
  EXPEDIENTE_READ_REPOSITORY,
  type ExpedienteReadRepository,
  type ReporteView,
} from '../ports/expediente-read.repository';

/** Reporte analítico de los expedientes ingresados entre `desde` y `hasta` (inclusive). */
export class ObtenerReporteQuery {
  constructor(
    readonly desde: Date,
    readonly hasta: Date,
  ) {}
}

export class RangoReporteInvalidoError extends ValidationError {
  constructor() {
    super('La fecha inicial del reporte no puede ser posterior a la final.');
  }
}

const MAX_DIAS = 366 * 5;

@QueryHandler(ObtenerReporteQuery)
export class ObtenerReporteHandler implements IQueryHandler<ObtenerReporteQuery, ReporteView> {
  constructor(@Inject(EXPEDIENTE_READ_REPOSITORY) private readonly readRepository: ExpedienteReadRepository) {}

  execute({ desde, hasta }: ObtenerReporteQuery): Promise<ReporteView> {
    if (desde > hasta) throw new RangoReporteInvalidoError();
    // Rangos muy amplios se acotan para mantener la consulta predecible.
    const minimo = new Date(hasta.getTime() - MAX_DIAS * 86_400_000);
    return this.readRepository.reporte(desde < minimo ? minimo : desde, hasta);
  }
}
