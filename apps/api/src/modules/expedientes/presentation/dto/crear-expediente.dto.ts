import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  ESPECIALIDADES,
  ROLES_PROCESALES,
  TIPOS_DOCUMENTO,
  type Especialidad,
  type RolProcesal,
  type TipoDocumento,
} from '../../domain/expediente.types';

export class CrearParteDto {
  @IsIn(ROLES_PROCESALES)
  rol: RolProcesal;

  @IsIn(TIPOS_DOCUMENTO)
  tipoDocumento: TipoDocumento;

  @IsString()
  @Length(6, 15)
  numeroDocumento: string;

  @IsString()
  @Length(3, 200)
  nombreCompleto: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  abogado?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  domicilioProcesal?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  casillaElectronica?: string;
}

export class CrearExpedienteDto {
  @IsString()
  @MaxLength(40)
  codigo: string;

  @IsIn(ESPECIALIDADES)
  especialidad: Especialidad;

  @IsString()
  @Length(3, 160)
  materia: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  sumilla?: string;

  @IsString()
  @Length(3, 160)
  organoJurisdiccional: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  juez?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  secretario?: string;

  @IsDateString()
  fechaInicio: string;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  montoPretension?: number;

  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => CrearParteDto)
  partes: CrearParteDto[];
}
