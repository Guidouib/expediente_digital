'use client';

import { Skeleton } from '@/components/ui/skeleton';
import type { AsyncState } from '@/hooks/use-async-resource';
import { ESTADO_META, ESTADOS } from '@/lib/constants';
import type { Estadisticas, EstadoExpediente } from '@/lib/types';
import { cn } from '@/lib/utils';

interface Props {
  estado: AsyncState<Estadisticas>;
  activo?: EstadoExpediente;
  onSeleccionar: (estado: EstadoExpediente) => void;
}

/** Tinte suave por estado, coherente con los badges (verde, ámbar, azul, rojo). */
const TINTE: Record<EstadoExpediente, { tarjeta: string; anillo: string; icono: string; rotulo: string; valor: string }> = {
  EN_TRAMITE: {
    tarjeta: 'border-emerald-200 bg-emerald-50',
    anillo: 'ring-emerald-500',
    icono: 'bg-emerald-600 text-white',
    rotulo: 'text-emerald-800',
    valor: 'text-emerald-800',
  },
  OBSERVADO: {
    tarjeta: 'border-amber-200 bg-amber-50',
    anillo: 'ring-amber-500',
    icono: 'bg-amber-500 text-white',
    rotulo: 'text-amber-800',
    valor: 'text-amber-700',
  },
  CONCLUIDO: {
    tarjeta: 'border-blue-200 bg-blue-50',
    anillo: 'ring-blue-500',
    icono: 'bg-blue-600 text-white',
    rotulo: 'text-blue-800',
    valor: 'text-blue-800',
  },
  ARCHIVADO: {
    tarjeta: 'border-rose-200 bg-rose-50',
    anillo: 'ring-red-500',
    icono: 'bg-rose-500 text-white',
    rotulo: 'text-rose-800',
    valor: 'text-rose-700',
  },
};

/** Totales por estado. Cada tarjeta es también un filtro rápido. */
export function StatsStrip({ estado, activo, onSeleccionar }: Props) {
  if (estado.status === 'error') return null;

  return (
    <section aria-label="Expedientes por estado" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {ESTADOS.map((e) => {
        const meta = ESTADO_META[e];
        const Icon = meta.icon;
        const seleccionado = activo === e;
        const valor = estado.status === 'success' ? estado.data.porEstado[e] : null;
        return (
          <button
            key={e}
            type="button"
            onClick={() => onSeleccionar(e)}
            aria-pressed={seleccionado}
            className={cn(
              'flex items-start gap-3 rounded-xl border p-4 text-left shadow-sm transition hover:shadow-md sm:p-5',
              TINTE[e].tarjeta,
              seleccionado && cn('ring-2 ring-offset-2 ring-offset-slate-100', TINTE[e].anillo),
            )}
          >
            <span className={cn('grid size-10 shrink-0 place-items-center rounded-lg shadow-sm', TINTE[e].icono)}>
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className={cn('block truncate text-sm font-semibold', TINTE[e].rotulo)}>{meta.label}</span>
              {valor === null ? (
                <Skeleton className="mt-1.5 h-7 w-10" />
              ) : (
                <span className={cn('block text-3xl font-bold tabular-nums', TINTE[e].valor)}>{valor}</span>
              )}
              <span className="hidden truncate text-xs text-slate-600 sm:block">
                {seleccionado ? 'Filtro aplicado · quitar' : meta.descripcion}
              </span>
            </span>
          </button>
        );
      })}
    </section>
  );
}
