import type { Prisma } from '@prisma/client';
import type { CriteriosBusqueda } from '../../../application/ports/expediente-read.repository';

export const FILTRO_STRATEGIES = Symbol('FILTRO_STRATEGIES');

/**
 * Strategy: cada filtro decide si aplica a los criterios y aporta su fragmento WHERE.
 * Añadir un filtro nuevo = crear una clase y registrarla; no se modifica código existente.
 */
export interface FiltroBusquedaStrategy {
  aplica(criterios: CriteriosBusqueda): boolean;
  construir(criterios: CriteriosBusqueda): Prisma.ExpedienteWhereInput;
}
