import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import { ExpedienteNoEncontradoError } from '../../domain/expediente.errors';
import { CodigoExpediente } from '../../domain/value-objects/codigo-expediente.vo';
import {
  EXPEDIENTE_READ_REPOSITORY,
  type ExpedienteDetalleView,
  type ExpedienteReadRepository,
} from '../ports/expediente-read.repository';

export class ObtenerExpedienteQuery {
  constructor(readonly codigo: string) {}
}

@QueryHandler(ObtenerExpedienteQuery)
export class ObtenerExpedienteHandler implements IQueryHandler<ObtenerExpedienteQuery, ExpedienteDetalleView> {
  constructor(@Inject(EXPEDIENTE_READ_REPOSITORY) private readonly readRepository: ExpedienteReadRepository) {}

  async execute({ codigo }: ObtenerExpedienteQuery): Promise<ExpedienteDetalleView> {
    const normalizado = CodigoExpediente.normalizar(codigo);
    const detalle = await this.readRepository.obtenerDetalle(normalizado);
    if (!detalle) throw new ExpedienteNoEncontradoError(normalizado);
    return detalle;
  }
}
