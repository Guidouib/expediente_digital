import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import {
  ESPECIALIDADES,
  ESTADOS_EXPEDIENTE,
  type Especialidad,
  type EstadoExpediente,
} from '../../domain/expediente.types';
import { ORDENES_BUSQUEDA, type OrdenBusqueda } from '../../application/ports/expediente-read.repository';

export class BuscarExpedientesDto {
  @IsOptional()
  @IsString()
  @MaxLength(40)
  codigo?: string;

  @IsOptional()
  @Matches(/^(\d{8}|\d{11}|[A-Z0-9]{9,12})$/, { message: 'documento debe ser un DNI (8), RUC (11) o CE válido' })
  documento?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1990)
  @Max(2100)
  anio?: number;

  @IsOptional()
  @IsIn(ESPECIALIDADES)
  especialidad?: Especialidad;

  @IsOptional()
  @IsIn(ESTADOS_EXPEDIENTE)
  estado?: EstadoExpediente;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  organo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsIn(ORDENES_BUSQUEDA)
  orden?: OrdenBusqueda;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize: number = 10;
}
