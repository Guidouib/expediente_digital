import { ETAPAS, ETAPA_INDEX } from '@/lib/constants';
import type { EstadoExpediente, EtapaProcesal } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Medidor compacto de etapa procesal: 5 tramos, el actual resaltado. */
export function EtapaMeter({ etapa, estado, className }: { etapa: EtapaProcesal; estado: EstadoExpediente; className?: string }) {
  const actual = ETAPA_INDEX[etapa];
  const label = ETAPAS[actual].label;
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="flex gap-0.5" role="img" aria-label={`Etapa ${actual + 1} de ${ETAPAS.length}: ${label}`}>
        {ETAPAS.map((e, i) => (
          <span
            key={e.id}
            className={cn(
              'h-1.5 w-4 rounded-full',
              i < actual || (i === actual && estado === 'CONCLUIDO')
                ? 'bg-sello-600'
                : i === actual
                  ? estado === 'OBSERVADO'
                    ? 'bg-amber-500'
                    : 'bg-sello-300'
                  : 'bg-slate-200',
            )}
          />
        ))}
      </div>
      <span className="text-xs font-medium text-slate-600">{label}</span>
    </div>
  );
}
