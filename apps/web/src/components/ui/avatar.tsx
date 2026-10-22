'use client';

import { iniciales, type Perfil } from '@/lib/preferencias';
import { cn } from '@/lib/utils';

export function Avatar({ perfil, className, punto }: { perfil: Perfil; className?: string; punto?: boolean }) {
  return (
    <span className={cn('relative grid shrink-0 place-items-center rounded-full bg-sello-700 font-bold text-white', className)}>
      {perfil.foto ? (
        // eslint-disable-next-line @next/next/no-img-element -- data URL local
        <img src={perfil.foto} alt="" className="size-full rounded-full object-cover" />
      ) : (
        iniciales(perfil.nombre)
      )}
      {punto && <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-emerald-400 ring-2 ring-sello-950" aria-label="En línea" />}
    </span>
  );
}
