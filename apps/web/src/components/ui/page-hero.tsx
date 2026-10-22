import { cn } from '@/lib/utils';

/** Banner de cabecera común a todos los módulos (mismo degradado esmeralda que la consulta). */
export function PageHero({
  eyebrow,
  titulo,
  descripcion,
  acciones,
  children,
  className,
}: {
  eyebrow: string;
  titulo: string;
  descripcion?: React.ReactNode;
  acciones?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        'relative overflow-hidden rounded-xl bg-linear-to-br from-sello-950 via-sello-900 to-teal-800 p-5 text-white shadow-md sm:p-7',
        className,
      )}
    >
      <span aria-hidden className="pointer-events-none absolute -right-20 -top-28 size-80 rounded-full bg-sello-500/20 blur-3xl" />
      <div className="relative">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-sello-200 ring-1 ring-inset ring-white/15">
              <span className="size-1.5 rounded-full bg-sello-400" aria-hidden /> {eyebrow}
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-[2.6rem]">{titulo}</h1>
            {descripcion && <p className="mt-2 max-w-3xl text-[15px] text-sello-100/90">{descripcion}</p>}
          </div>
          {acciones && <div className="flex shrink-0 flex-wrap gap-2">{acciones}</div>}
        </div>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </header>
  );
}
