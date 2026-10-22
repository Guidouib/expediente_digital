import { Inject, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { CriteriosBusqueda } from '../../../application/ports/expediente-read.repository';
import { FILTRO_STRATEGIES, type FiltroBusquedaStrategy } from './filtro-busqueda.strategy';

/** Composite: combina con AND los fragmentos de todas las estrategias aplicables. */
@Injectable()
export class ExpedienteWhereBuilder {
  constructor(@Inject(FILTRO_STRATEGIES) private readonly estrategias: FiltroBusquedaStrategy[]) {}

  construir(criterios: CriteriosBusqueda): Prisma.ExpedienteWhereInput {
    const condiciones = this.estrategias.filter((e) => e.aplica(criterios)).map((e) => e.construir(criterios));
    return condiciones.length > 0 ? { AND: condiciones } : {};
  }
}
