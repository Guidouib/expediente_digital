import { IsISO8601 } from 'class-validator';

export class ReporteDto {
  /** Fecha inicial (YYYY-MM-DD). */
  @IsISO8601({ strict: true })
  desde!: string;

  /** Fecha final (YYYY-MM-DD), inclusive. */
  @IsISO8601({ strict: true })
  hasta!: string;
}
