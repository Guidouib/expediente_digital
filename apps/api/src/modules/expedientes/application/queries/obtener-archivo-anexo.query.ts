import { Inject } from '@nestjs/common';
import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import type { Readable } from 'node:stream';
import { NotFoundError } from '../../../../shared/domain/errors';
import { DOCUMENT_STORAGE, type DocumentStorage } from '../ports/document-storage.port';
import {
  EXPEDIENTE_READ_REPOSITORY,
  type ArchivoAnexoView,
  type ExpedienteReadRepository,
} from '../ports/expediente-read.repository';

export class ObtenerArchivoAnexoQuery {
  constructor(readonly anexoId: string) {}
}

export interface ArchivoAnexo {
  meta: ArchivoAnexoView;
  contenido: Readable;
}

@QueryHandler(ObtenerArchivoAnexoQuery)
export class ObtenerArchivoAnexoHandler implements IQueryHandler<ObtenerArchivoAnexoQuery, ArchivoAnexo> {
  constructor(
    @Inject(EXPEDIENTE_READ_REPOSITORY) private readonly readRepository: ExpedienteReadRepository,
    @Inject(DOCUMENT_STORAGE) private readonly storage: DocumentStorage,
  ) {}

  async execute({ anexoId }: ObtenerArchivoAnexoQuery): Promise<ArchivoAnexo> {
    const meta = await this.readRepository.obtenerArchivoAnexo(anexoId);
    if (!meta) throw new NotFoundError(`No existe el anexo ${anexoId}.`);

    const contenido = await this.storage.abrir(meta.storageKey);
    if (!contenido) throw new NotFoundError(`El archivo del anexo ${meta.nombre} no está disponible.`);

    return { meta, contenido };
  }
}
