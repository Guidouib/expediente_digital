import { ESTADO_META } from '@/lib/constants';
import type { EstadoExpediente } from '@/lib/types';
import { cn } from '@/lib/utils';

export function EstadoBadge({
  estado,
  size = 'md',
  className,
}: {
  estado: EstadoExpediente;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const meta = ESTADO_META[estado];
  const Icon = meta.icon;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full font-semibold ring-1 ring-inset',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        meta.badge,
        className,
      )}
    >
      <Icon className={size === 'sm' ? 'size-3' : 'size-3.5'} aria-hidden />
      {meta.label}
    </span>
  );
}
