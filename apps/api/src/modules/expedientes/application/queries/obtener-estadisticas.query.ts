import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import {
  EXPEDIENTE_READ_REPOSITORY,
  type EstadisticasView,
  type ExpedienteReadRepository,
} from '../ports/expediente-read.repository';

export class ObtenerEstadisticasQuery {}

@QueryHandler(ObtenerEstadisticasQuery)
export class ObtenerEstadisticasHandler implements IQueryHandler<ObtenerEstadisticasQuery, EstadisticasView> {
  constructor(@Inject(EXPEDIENTE_READ_REPOSITORY) private readonly readRepository: ExpedienteReadRepository) {}

  execute(): Promise<EstadisticasView> {
    return this.readRepository.estadisticas();
  }
}
