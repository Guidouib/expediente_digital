import { ValidationError } from '../../../../shared/domain/errors';
import type { TipoDocumento } from '../expediente.types';

const PESOS_RUC = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
const PREFIJOS_RUC = ['10', '15', '16', '17', '20'];

export class DocumentoIdentidad {
  private constructor(
    readonly tipo: TipoDocumento,
    readonly numero: string,
  ) {}

  static crear(tipo: TipoDocumento, raw: string): DocumentoIdentidad {
    const numero = raw.trim().toUpperCase();
    const validador = VALIDADORES[tipo];
    if (!validador(numero)) {
      throw new ValidationError(`${tipo} inválido: "${raw}".`);
    }
    return new DocumentoIdentidad(tipo, numero);
  }

  /** Infiere el tipo a partir del número (útil para búsquedas por DNI/RUC). */
  static inferirTipo(numero: string): TipoDocumento | null {
    if (/^\d{8}$/.test(numero)) return 'DNI';
    if (/^\d{11}$/.test(numero)) return 'RUC';
    return null;
  }

  static esRucValido(ruc: string): boolean {
    if (!/^\d{11}$/.test(ruc) || !PREFIJOS_RUC.includes(ruc.slice(0, 2))) return false;
    const suma = PESOS_RUC.reduce((acc, peso, i) => acc + peso * Number(ruc[i]), 0);
    const resto = 11 - (suma % 11);
    const digito = resto === 10 ? 0 : resto === 11 ? 1 : resto;
    return digito === Number(ruc[10]);
  }

  equals(otro: DocumentoIdentidad): boolean {
    return this.tipo === otro.tipo && this.numero === otro.numero;
  }
}

const VALIDADORES: Record<TipoDocumento, (n: string) => boolean> = {
  DNI: (n) => /^\d{8}$/.test(n),
  RUC: (n) => DocumentoIdentidad.esRucValido(n),
  CE: (n) => /^[A-Z0-9]{9,12}$/.test(n),
  PASAPORTE: (n) => /^[A-Z0-9]{6,12}$/.test(n),
};
