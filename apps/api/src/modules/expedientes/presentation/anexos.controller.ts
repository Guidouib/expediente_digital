import { Controller, Get, Param, ParseUUIDPipe, Query, StreamableFile } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ObtenerArchivoAnexoQuery, type ArchivoAnexo } from '../application/queries/obtener-archivo-anexo.query';

@Controller({ path: 'anexos', version: '1' })
export class AnexosController {
  constructor(private readonly queryBus: QueryBus) {}

  /**
   * GET /api/v1/anexos/:id/contenido            → en línea (visor del frontend)
   * GET /api/v1/anexos/:id/contenido?descarga=1 → adjunto (botón Descargar)
   */
  @Get(':id/contenido')
  async contenido(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Query('descarga') descarga?: string,
  ): Promise<StreamableFile> {
    const { meta, contenido }: ArchivoAnexo = await this.queryBus.execute(new ObtenerArchivoAnexoQuery(id));
    return new StreamableFile(contenido, {
      type: meta.mimeType,
      length: meta.tamanoBytes,
      disposition: `${descarga !== undefined ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(meta.nombre)}`,
    });
  }
}
