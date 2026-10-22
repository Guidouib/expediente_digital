import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import type { Paginacion, Paginado } from '../../../../shared/application/paginado';
import {
  EXPEDIENTE_READ_REPOSITORY,
  type CriteriosBusqueda,
  type ExpedienteReadRepository,
  type ExpedienteResumenView,
} from '../ports/expediente-read.repository';

export class BuscarExpedientesQuery {
  constructor(
    readonly criterios: CriteriosBusqueda,
    readonly paginacion: Paginacion,
  ) {}
}

@QueryHandler(BuscarExpedientesQuery)
export class BuscarExpedientesHandler
  implements IQueryHandler<BuscarExpedientesQuery, Paginado<ExpedienteResumenView>>
{
  constructor(@Inject(EXPEDIENTE_READ_REPOSITORY) private readonly readRepository: ExpedienteReadRepository) {}

  execute({ criterios, paginacion }: BuscarExpedientesQuery): Promise<Paginado<ExpedienteResumenView>> {
    return this.readRepository.buscar(normalizar(criterios), paginacion);
  }
}

function normalizar(c: CriteriosBusqueda): CriteriosBusqueda {
  return {
    ...c,
    codigo: c.codigo?.trim().toUpperCase() || undefined,
    documento: c.documento?.trim() || undefined,
    organo: c.organo?.trim() || undefined,
    texto: c.texto?.trim() || undefined,
  };
}
