import { Skeleton } from '@/components/ui/skeleton';
import { ui } from '@/lib/ui';
import { cn } from '@/lib/utils';

/** Misma geometría que ExpedienteView: ficha técnica, indicadores y cronología. */
export default function LoadingExpediente() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando expediente">
      <Skeleton className="h-4 w-36" />

      <div className={cn(ui.card, 'overflow-hidden')}>
        <div className="space-y-3 p-5 sm:p-6">
          <div className="flex gap-2">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-7 w-24 rounded-full" />
          </div>
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-full max-w-2xl" />
        </div>
        <div className="grid gap-px border-t border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="space-y-2 bg-white px-5 py-4 sm:px-6">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-40" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-5 gap-2 border-t border-slate-200 px-5 py-5 sm:px-6">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-2 rounded-full" />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={cn(ui.card, 'space-y-2 p-4 sm:p-5')}>
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-14" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className={cn(ui.card, 'overflow-hidden')}>
          <div className="flex gap-6 border-b border-slate-200 px-6 py-4">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-28" />
            ))}
          </div>
          <div className="space-y-5 p-5 sm:p-6">
            <Skeleton className="h-10 w-full" />
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="grid grid-cols-[40px_1fr] gap-3 sm:grid-cols-[84px_40px_1fr] sm:gap-4">
                <div className="hidden space-y-1.5 sm:block">
                  <Skeleton className="ml-auto h-6 w-8" />
                  <Skeleton className="ml-auto h-3 w-16" />
                </div>
                <Skeleton className="size-10 rounded-full" />
                <div className="space-y-2 rounded-lg border border-slate-200 p-4">
                  <Skeleton className="h-3 w-40" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  );
}
