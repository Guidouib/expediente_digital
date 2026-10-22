import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import type { Paginado } from '../../../shared/application/paginado';
import { CrearExpedienteCommand, type CrearExpedienteResultado } from '../application/commands/crear-expediente.command';
import type {
  EstadisticasView,
  ExpedienteDetalleView,
  ExpedienteResumenView,
  ReporteView,
} from '../application/ports/expediente-read.repository';
import { BuscarExpedientesQuery } from '../application/queries/buscar-expedientes.query';
import { ObtenerEstadisticasQuery } from '../application/queries/obtener-estadisticas.query';
import { ObtenerExpedienteQuery } from '../application/queries/obtener-expediente.query';
import { ObtenerReporteQuery } from '../application/queries/obtener-reporte.query';
import { BuscarExpedientesDto } from './dto/buscar-expedientes.dto';
import { CrearExpedienteDto } from './dto/crear-expediente.dto';
import { ReporteDto } from './dto/reporte.dto';

@Controller({ path: 'expedientes', version: '1' })
export class ExpedientesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  /** GET /api/v1/expedientes?codigo=&documento=&anio=&especialidad=&estado=&organo=&q=&orden=&page=&pageSize= */
  @Get()
  buscar(@Query() dto: BuscarExpedientesDto): Promise<Paginado<ExpedienteResumenView>> {
    const { page, pageSize, q, ...filtros } = dto;
    return this.queryBus.execute(new BuscarExpedientesQuery({ ...filtros, texto: q }, { page, pageSize }));
  }

  @Get('estadisticas')
  estadisticas(): Promise<EstadisticasView> {
    return this.queryBus.execute(new ObtenerEstadisticasQuery());
  }

  /** GET /api/v1/expedientes/reportes?desde=2026-01-01&hasta=2026-12-31 */
  @Get('reportes')
  reporte(@Query() dto: ReporteDto): Promise<ReporteView> {
    return this.queryBus.execute(new ObtenerReporteQuery(new Date(dto.desde), new Date(`${dto.hasta}T23:59:59.999Z`)));
  }

  @Get(':codigo')
  detalle(@Param('codigo') codigo: string): Promise<ExpedienteDetalleView> {
    return this.queryBus.execute(new ObtenerExpedienteQuery(codigo));
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  crear(@Body() dto: CrearExpedienteDto): Promise<CrearExpedienteResultado> {
    return this.commandBus.execute(new CrearExpedienteCommand(dto));
  }
}
