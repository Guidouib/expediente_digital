import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { CriteriosBusqueda } from '../../../application/ports/expediente-read.repository';
import { CodigoExpediente } from '../../../domain/value-objects/codigo-expediente.vo';
import type { FiltroBusquedaStrategy } from './filtro-busqueda.strategy';

/** Código completo → igualdad exacta (usa el índice UNIQUE). Parcial → coincidencia por prefijo/contenido. */
@Injectable()
export class CodigoFiltro implements FiltroBusquedaStrategy {
  aplica(c: CriteriosBusqueda): boolean {
    return !!c.codigo;
  }

  construir({ codigo }: CriteriosBusqueda): Prisma.ExpedienteWhereInput {
    const valor = CodigoExpediente.normalizar(codigo!);
    return CodigoExpediente.esCompleto(valor)
      ? { codigo: valor }
      : { codigo: { contains: valor, mode: 'insensitive' } };
  }
}

/** DNI/RUC de cualquier parte procesal (índice en partes_procesales.numero_documento). */
@Injectable()
export class DocumentoParteFiltro implements FiltroBusquedaStrategy {
  aplica(c: CriteriosBusqueda): boolean {
    return !!c.documento;
  }

  construir({ documento }: CriteriosBusqueda): Prisma.ExpedienteWhereInput {
    return { partes: { some: { numeroDocumento: documento } } };
  }
}

@Injectable()
export class AnioFiltro implements FiltroBusquedaStrategy {
  aplica(c: CriteriosBusqueda): boolean {
    return c.anio != null;
  }

  construir({ anio }: CriteriosBusqueda): Prisma.ExpedienteWhereInput {
    return { anio };
  }
}

@Injectable()
export class EspecialidadFiltro implements FiltroBusquedaStrategy {
  aplica(c: CriteriosBusqueda): boolean {
    return !!c.especialidad;
  }

  construir({ especialidad }: CriteriosBusqueda): Prisma.ExpedienteWhereInput {
    return { especialidad };
  }
}

@Injectable()
export class EstadoFiltro implements FiltroBusquedaStrategy {
  aplica(c: CriteriosBusqueda): boolean {
    return !!c.estado;
  }

  construir({ estado }: CriteriosBusqueda): Prisma.ExpedienteWhereInput {
    return { estado };
  }
}

/** Juzgado: coincidencia parcial para admitir "Juzgado Civil" o el nombre completo. */
@Injectable()
export class OrganoFiltro implements FiltroBusquedaStrategy {
  aplica(c: CriteriosBusqueda): boolean {
    return !!c.organo;
  }

  construir({ organo }: CriteriosBusqueda): Prisma.ExpedienteWhereInput {
    return { organoJurisdiccional: { contains: organo!, mode: 'insensitive' } };
  }
}

/** Texto libre sobre materia, sumilla y nombres de partes (acelerado por índices pg_trgm). */
@Injectable()
export class TextoLibreFiltro implements FiltroBusquedaStrategy {
  aplica(c: CriteriosBusqueda): boolean {
    return !!c.texto && c.texto.length >= 2;
  }

  construir({ texto }: CriteriosBusqueda): Prisma.ExpedienteWhereInput {
    const contains = { contains: texto!, mode: 'insensitive' as const };
    return {
      OR: [
        { materia: contains },
        { sumilla: contains },
        { organoJurisdiccional: contains },
        { partes: { some: { nombreCompleto: contains } } },
      ],
    };
  }
}

export const FILTROS_BUSQUEDA = [
  CodigoFiltro,
  DocumentoParteFiltro,
  AnioFiltro,
  EspecialidadFiltro,
  EstadoFiltro,
  OrganoFiltro,
  TextoLibreFiltro,
];
