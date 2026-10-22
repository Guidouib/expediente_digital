import { Module } from '@nestjs/common';
import { CrearExpedienteHandler } from './application/commands/crear-expediente.handler';
import { ExpedienteCreadoHandler } from './application/events/expediente-creado.handler';
import { DOCUMENT_STORAGE } from './application/ports/document-storage.port';
import { EXPEDIENTE_READ_REPOSITORY } from './application/ports/expediente-read.repository';
import { BuscarExpedientesHandler } from './application/queries/buscar-expedientes.query';
import { ObtenerArchivoAnexoHandler } from './application/queries/obtener-archivo-anexo.query';
import { ObtenerEstadisticasHandler } from './application/queries/obtener-estadisticas.query';
import { ObtenerExpedienteHandler } from './application/queries/obtener-expediente.query';
import { ObtenerReporteHandler } from './application/queries/obtener-reporte.query';
import { EXPEDIENTE_REPOSITORY } from './domain/expediente.repository';
import { PrismaExpedienteQueryRepository } from './infrastructure/persistence/prisma-expediente-query.repository';
import { PrismaExpedienteRepository } from './infrastructure/persistence/prisma-expediente.repository';
import { ExpedienteWhereBuilder } from './infrastructure/persistence/search/expediente-where.builder';
import { FILTRO_STRATEGIES, type FiltroBusquedaStrategy } from './infrastructure/persistence/search/filtro-busqueda.strategy';
import { FILTROS_BUSQUEDA } from './infrastructure/persistence/search/filtros.strategies';
import { LocalDiskStorage } from './infrastructure/storage/local-disk.storage';
import { AnexosController } from './presentation/anexos.controller';
import { ExpedientesController } from './presentation/expedientes.controller';

@Module({
  controllers: [ExpedientesController, AnexosController],
  providers: [
    // Application
    CrearExpedienteHandler,
    BuscarExpedientesHandler,
    ObtenerExpedienteHandler,
    ObtenerEstadisticasHandler,
    ObtenerReporteHandler,
    ObtenerArchivoAnexoHandler,
    ExpedienteCreadoHandler,
    // Puertos → adaptadores
    { provide: EXPEDIENTE_REPOSITORY, useClass: PrismaExpedienteRepository },
    { provide: EXPEDIENTE_READ_REPOSITORY, useClass: PrismaExpedienteQueryRepository },
    { provide: DOCUMENT_STORAGE, useClass: LocalDiskStorage },
    // Strategies de búsqueda (multi-provider)
    ...FILTROS_BUSQUEDA,
    {
      provide: FILTRO_STRATEGIES,
      useFactory: (...estrategias: FiltroBusquedaStrategy[]) => estrategias,
      inject: FILTROS_BUSQUEDA,
    },
    ExpedienteWhereBuilder,
  ],
})
export class ExpedientesModule {}
