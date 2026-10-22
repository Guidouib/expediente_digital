/**
 * Recetas de clases del sistema de diseño. Cada componente compone estas piezas en lugar
 * de inventar variantes propias; así todas las tarjetas, campos y botones se ven iguales.
 * Documentación: docs/DISENO.md
 */
export const ui = {
  // ── Superficies ──
  card: 'rounded-xl border border-slate-200 bg-white shadow-sm',
  cardHeader: 'flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6',
  cardBody: 'p-5 sm:p-6',
  cardFooter: 'flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-5 py-3 sm:px-6',
  inset: 'rounded-lg border border-slate-200 bg-slate-50',

  // ── Tipografía ──
  pageTitle: 'font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl',
  pageSubtitle: 'mt-1 text-sm text-slate-500 sm:text-base',
  cardTitle: 'text-base font-semibold text-slate-900',
  cardSubtitle: 'text-sm text-slate-500',
  sectionLabel: 'text-xs font-semibold uppercase tracking-wider text-slate-500',
  fieldLabel: 'text-xs font-medium text-slate-500',
  fieldValue: 'text-sm font-semibold text-slate-900',
  code: 'font-mono text-[13px] font-medium tracking-tight text-slate-700',

  // ── Controles ──
  input:
    'h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-xs outline-none transition placeholder:text-slate-400 focus:border-sello-600 focus:ring-4 focus:ring-sello-600/15',
  select:
    'h-10 w-full appearance-none rounded-lg border border-slate-300 bg-white bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 fill=%27none%27 stroke=%27%2364748b%27 stroke-width=%272%27%3E%3Cpath d=%27m4 6 4 4 4-4%27/%3E%3C/svg%3E")] bg-[position:right_0.65rem_center] bg-no-repeat pl-3 pr-9 text-sm text-slate-900 shadow-xs outline-none transition focus:border-sello-600 focus:ring-4 focus:ring-sello-600/15',
  btn: 'inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition disabled:pointer-events-none disabled:opacity-50',
  btnPrimary: 'bg-sello-700 text-white shadow-sm hover:bg-sello-800 active:bg-sello-900',
  btnSecondary: 'border border-slate-300 bg-white text-slate-700 shadow-xs hover:bg-slate-50 hover:text-slate-900',
  btnGhost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  btnSm: 'h-8 px-3 text-xs',
  iconBtn: 'grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900',

  // ── Chips de filtro ──
  chip: 'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition',
  chipOff: 'border-slate-300 bg-white text-slate-600 hover:border-slate-400 hover:text-slate-900',
  chipOn: 'border-sello-700 bg-sello-700 text-white',
  kbd: 'rounded border border-slate-300 bg-slate-50 px-1.5 font-mono text-[11px] font-medium text-slate-500',
} as const;
