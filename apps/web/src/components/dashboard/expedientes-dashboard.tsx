'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { useAsyncResource } from '@/hooks/use-async-resource';
import { buscarExpedientes, criteriosAParams, obtenerEstadisticas } from '@/lib/api';
import { ESPECIALIDADES, ESTADOS } from '@/lib/constants';
import type { CriteriosBusqueda, Especialidad, EstadoExpediente, OrdenBusqueda } from '@/lib/types';

const ORDENES: OrdenBusqueda[] = ['recientes', 'antiguos', 'movimiento', 'codigo'];
import { AdvancedSearch } from './advanced-search';
import { ResultsList } from './results-list';
import { StatsStrip } from './stats-strip';

function leerCriterios(params: URLSearchParams): CriteriosBusqueda {
  const entero = (k: string) => {
    const n = Number(params.get(k));
    return Number.isInteger(n) && n > 0 ? n : undefined;
  };
  const especialidad = params.get('especialidad') as Especialidad | null;
  const estado = params.get('estado') as EstadoExpediente | null;
  return {
    codigo: params.get('codigo') || undefined,
    q: params.get('q') || undefined,
    documento: params.get('documento') || undefined,
    anio: entero('anio'),
    especialidad: especialidad && ESPECIALIDADES.includes(especialidad) ? especialidad : undefined,
    estado: estado && ESTADOS.includes(estado) ? estado : undefined,
    organo: params.get('organo') || undefined,
    orden: ORDENES.includes(params.get('orden') as OrdenBusqueda) ? (params.get('orden') as OrdenBusqueda) : undefined,
    page: entero('page'),
  };
}

/** Los criterios viven en la URL: las búsquedas se pueden compartir y el botón Atrás funciona. */
export function ExpedientesDashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const criterios = useMemo(() => leerCriterios(new URLSearchParams(searchParams.toString())), [searchParams]);
  const clave = criteriosAParams(criterios).toString();

  const navegar = useCallback(
    (c: CriteriosBusqueda) => {
      const qs = criteriosAParams(c).toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  /** Cualquier cambio de filtro vuelve a la página 1, salvo que el parche indique otra. */
  const aplicar = useCallback(
    (patch: Partial<CriteriosBusqueda>) => navegar({ ...criterios, page: undefined, ...patch }),
    [criterios, navegar],
  );
  const limpiar = useCallback(() => navegar({}), [navegar]);

  const resultados = useAsyncResource(clave, (signal) => buscarExpedientes(criterios, signal));
  const estadisticas = useAsyncResource('estadisticas', obtenerEstadisticas);

  return (
    <div className="space-y-6 lg:space-y-8">
      <header className="relative overflow-hidden rounded-xl bg-linear-to-br from-sello-950 via-sello-900 to-teal-800 p-5 shadow-md sm:p-7">
        <span aria-hidden className="pointer-events-none absolute -right-20 -top-28 size-80 rounded-full bg-sello-500/20 blur-3xl" />
        <div className="relative">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-sello-200 ring-1 ring-inset ring-white/15">
            <span className="size-1.5 rounded-full bg-sello-400" aria-hidden /> Mesa de consulta judicial
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-[2.6rem]">Consulta de expedientes</h1>
          <p className="mt-2 max-w-3xl text-[15px] text-sello-100/90">
            Busque por número de expediente, materia o nombre de una parte. Use los filtros para acotar por DNI o RUC, año,
            especialidad o juzgado.
          </p>
          <div className="mt-6">
            <AdvancedSearch
              criterios={criterios}
              organos={estadisticas.status === 'success' ? estadisticas.data.organos : []}
              onPatch={aplicar}
              onLimpiar={limpiar}
            />
          </div>
        </div>
      </header>

      <StatsStrip
        estado={estadisticas}
        activo={criterios.estado}
        onSeleccionar={(estado) => aplicar({ estado: estado === criterios.estado ? undefined : estado })}
      />

      <ResultsList
        estado={resultados}
        orden={criterios.orden ?? 'recientes'}
        onOrden={(orden) => aplicar({ orden: orden === 'recientes' ? undefined : orden })}
        onPagina={(page) => {
          aplicar({ page });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onLimpiar={limpiar}
        hayFiltros={clave !== ''}
      />
    </div>
  );
}
