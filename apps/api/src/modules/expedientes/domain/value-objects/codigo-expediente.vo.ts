import { ValidationError } from '../../../../shared/domain/errors';

/**
 * Número único de expediente: NNNNN-AAAA-I-DDDD-XX-EE-NN
 *   correlativo · año · incidente · distrito judicial · órgano · especialidad · juzgado
 * Ejemplo: 00221-2026-0-2101-JR-CI-01
 */
const PATRON = /^(\d{5})-(\d{4})-(\d{1,2})-(\d{4})-([A-Z]{2})-([A-Z]{2})-(\d{2})$/;
const ANIO_MINIMO = 1990;

export class CodigoExpediente {
  private constructor(
    readonly valor: string,
    readonly anio: number,
  ) {}

  static crear(raw: string, hoy: Date = new Date()): CodigoExpediente {
    const valor = CodigoExpediente.normalizar(raw);
    const match = PATRON.exec(valor);
    if (!match) {
      throw new ValidationError(
        `Código de expediente inválido: "${raw}". Formato esperado: 00000-AAAA-0-0000-XX-XX-00`,
      );
    }
    const anio = Number(match[2]);
    if (anio < ANIO_MINIMO || anio > hoy.getFullYear()) {
      throw new ValidationError(`El año ${anio} del código de expediente está fuera de rango.`);
    }
    return new CodigoExpediente(valor, anio);
  }

  static normalizar(raw: string): string {
    return raw.trim().toUpperCase().replace(/\s+/g, '');
  }

  static esCompleto(raw: string): boolean {
    return PATRON.test(CodigoExpediente.normalizar(raw));
  }

  equals(otro: CodigoExpediente): boolean {
    return this.valor === otro.valor;
  }

  toString(): string {
    return this.valor;
  }
}
