import { Skeleton } from '@/components/ui/skeleton';
import { ui } from '@/lib/ui';
import { cn } from '@/lib/utils';

/**
 * Esqueleto con la misma geometría que la tabla de resultados.
 * `embebido`: solo las filas, dentro de la tarjeta de resultados ya montada.
 */
export function ResultsSkeleton({ count = 5, embebido = false }: { count?: number; embebido?: boolean }) {
  const filas = (
    <ul className="divide-y divide-slate-200" aria-busy="true" aria-label="Cargando expedientes">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="flex items-start gap-6 px-4 py-4 sm:px-6">
          <div className="flex-1 space-y-2 md:max-w-64">
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-32" />
          </div>
          <div className="hidden flex-1 space-y-2 md:block">
            <Skeleton className="h-4 w-52" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="hidden h-3 w-28 lg:block" />
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="hidden h-4 w-24 md:block" />
        </li>
      ))}
    </ul>
  );

  if (embebido) return filas;

  return (
    <div className="space-y-6 lg:space-y-8">
      <div className="space-y-3 rounded-xl bg-sello-900 p-5 shadow-md sm:p-7">
        <div className="h-3 w-40 rounded bg-white/15" />
        <div className="h-9 w-80 max-w-full rounded bg-white/20" />
        <div className="h-4 w-full max-w-xl rounded bg-white/10" />
        <div className="mt-6 h-24 rounded-xl bg-white/90" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className={cn(ui.card, 'overflow-hidden')}>
        <div className={ui.cardHeader}>
          <div className="space-y-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
        {filas}
      </div>
    </div>
  );
}
