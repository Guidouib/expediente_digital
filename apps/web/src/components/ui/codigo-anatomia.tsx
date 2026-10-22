'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { segmentarCodigo } from '@/lib/codigo';
import { cn } from '@/lib/utils';

interface Props {
  codigo: string;
  /** hero: cabecera del expediente · live: se arma mientras se escribe en el buscador. */
  variant?: 'hero' | 'live';
  className?: string;
}

/**
 * Elemento distintivo: el número de expediente desarmado en sus segmentos reales,
 * cada uno con su rótulo y, cuando se reconoce, su significado.
 */
export function CodigoAnatomia({ codigo, variant = 'hero', className }: Props) {
  const segmentos = segmentarCodigo(codigo);
  const hero = variant === 'hero';

  return (
    <div className={cn('flex flex-wrap items-start gap-y-2', className)} aria-label={`Expediente ${codigo}`}>
      {segmentos.map((s, i) => (
        <div key={s.clave} className="flex items-start">
          {i > 0 && (
            <span
              aria-hidden
              className={cn('select-none font-mono text-slate-300', hero ? 'px-1 text-2xl sm:text-3xl' : 'px-0.5 text-base')}
            >
              –
            </span>
          )}
          <div className="flex flex-col">
            <span
              className={cn(
                'font-mono font-medium tabular-nums tracking-tight transition-colors',
                hero ? 'text-2xl text-tinta sm:text-3xl' : 'text-base',
                !hero && (s.completo ? 'text-tinta' : s.valor ? 'text-sello-500' : 'text-slate-300'),
              )}
            >
              {s.valor || s.plantilla}
            </span>
            <span
              className={cn(
                'mt-1 border-t pt-0.5 font-display text-[10px] font-semibold uppercase leading-none tracking-[0.12em]',
                s.completo ? 'border-sello-300 text-slate-500' : 'border-slate-200 text-slate-400',
              )}
            >
              {s.rotulo}
            </span>
            <AnimatePresence initial={false}>
              {s.significado && (
                <motion.span
                  initial={{ opacity: 0, y: -2 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-0.5 max-w-24 text-[10px] leading-tight text-sello-700"
                >
                  {s.significado}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
      ))}
    </div>
  );
}
