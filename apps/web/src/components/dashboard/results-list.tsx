'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpDown,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  FolderSearch,
  LayoutGrid,
  List,
  MoreHorizontal,
  PanelTopOpen,
  RefreshCw,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EstadoBadge } from '@/components/ui/estado-badge';
import { EtapaMeter } from '@/components/ui/etapa-meter';
import type { AsyncState } from '@/hooks/use-async-resource';
import { ESPECIALIDAD_LABEL, ROL_LABEL, ROLES_ACTIVOS } from '@/lib/constants';
import { agregarMiExpediente, quitarMiExpediente, useMisExpedientes } from '@/hooks/use-mis-expedientes';
import { crearStoreLocal } from '@/lib/local-store';
import type { ExpedienteResumen, OrdenBusqueda, Paginado } from '@/lib/types';
import { ui } from '@/lib/ui';
import { cn, formatFecha, formatFechaHora, formatRelativo } from '@/lib/utils';
import { ResultsSkeleton } from './results-skeleton';

interface Props {
  estado: AsyncState<Paginado<ExpedienteResumen>> & { reintentar: () => void };
  orden: OrdenBusqueda;
  onOrden: (orden: OrdenBusqueda) => void;
  onPagina: (page: number) => void;
  onLimpiar: () => void;
  hayFiltros: boolean;
}

type Vista = 'lista' | 'grilla';
const vistaStore = crearStoreLocal<Vista>('expediente-digital:vista-resultados', 'lista');

const ORDENES: { id: OrdenBusqueda; label: string }[] = [
  { id: 'recientes', label: 'Más recientes' },
  { id: 'movimiento', label: 'Último movimiento' },
  { id: 'antiguos', label: 'Más antiguos' },
  { id: 'codigo', label: 'N° de expediente' },
];

/** Menú "⋯" abierto: se posiciona con coordenadas fijas para no quedar recortado por la tabla. */
interface MenuAbierto {
  expediente: ExpedienteResumen;
  top: number;
  right: number;
}

export function ResultsList({ estado, orden, onOrden, onPagina, onLimpiar, hayFiltros }: Props) {
  const data = estado.status === 'success' ? estado.data : null;
  const vista = vistaStore.usar();
  const [menu, setMenu] = useState<MenuAbierto | null>(null);
  const [vistaRapida, setVistaRapida] = useState<ExpedienteResumen | null>(null);
  // Referencias estables: los efectos de menú y modal dependen de ellas.
  const cerrarMenu = useCallback(() => setMenu(null), []);
  const cerrarVistaRapida = useCallback(() => setVistaRapida(null), []);

  const abrirMenu = (expediente: ExpedienteResumen, boton: HTMLElement) => {
    const r = boton.getBoundingClientRect();
    setMenu((m) => (m?.expediente.id === expediente.id ? null : { expediente, top: r.bottom + 6, right: window.innerWidth - r.right }));
  };

  return (
    <section aria-labelledby="titulo-resultados" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
      {/* Barra de herramientas */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3.5 sm:px-6">
        <div className="min-w-0">
          <h2 id="titulo-resultados" className={ui.cardTitle}>
            {hayFiltros ? 'Resultados de la búsqueda' : 'Expedientes recientes'}
          </h2>
          <p className="text-sm text-slate-500" aria-live="polite">
            {estado.status === 'loading' ? (
              'Buscando…'
            ) : data ? (
              <>
                <span className="font-bold text-sello-700">{data.total}</span> {data.total === 1 ? 'expediente encontrado' : 'expedientes encontrados'}
              </>
            ) : (
              ' '
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="relative flex items-center">
            <span className="sr-only">Ordenar por</span>
            <ArrowUpDown className="pointer-events-none absolute left-3 size-4 text-slate-500" aria-hidden />
            <select value={orden} onChange={(e) => onOrden(e.target.value as OrdenBusqueda)} className={cn(ui.select, 'h-9 w-auto pl-9 text-sm font-medium')}>
              {ORDENES.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.id === orden ? `Ordenar: ${o.label}` : o.label}
                </option>
              ))}
            </select>
          </label>

          <div className="hidden rounded-lg border border-slate-300 bg-white p-0.5 shadow-xs md:flex" role="group" aria-label="Tipo de vista">
            {(
              [
                ['lista', 'Lista', List],
                ['grilla', 'Grilla', LayoutGrid],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                aria-pressed={vista === id}
                onClick={() => vistaStore.escribir(id)}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition',
                  vista === id ? 'bg-sello-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100',
                )}
              >
                <Icon className="size-4" aria-hidden /> {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {estado.status === 'loading' && <ResultsSkeleton embebido />}

      {estado.status === 'error' && (
        <div className="px-6 py-14 text-center">
          <p className="font-semibold text-red-800">No se pudo consultar los expedientes</p>
          <p className="mt-1 text-sm text-slate-600">{estado.error}</p>
          <button type="button" onClick={estado.reintentar} className={cn(ui.btn, ui.btnSecondary, 'mt-5')}>
            <RefreshCw className="size-4" aria-hidden /> Reintentar
          </button>
        </div>
      )}

      {data && data.items.length === 0 && (
        <div className="px-6 py-16 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-slate-100">
            <FolderSearch className="size-6 text-slate-500" aria-hidden />
          </span>
          <p className="mt-4 text-base font-semibold text-slate-900">Ningún expediente coincide con la búsqueda</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Revise el número de expediente o quite algún filtro. Para buscar por persona, use su DNI o RUC en Filtros.
          </p>
          {hayFiltros && (
            <button type="button" onClick={onLimpiar} className={cn(ui.btn, ui.btnPrimary, 'mt-5')}>
              Quitar filtros
            </button>
          )}
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          {/* Escritorio · lista: tabla */}
          {vista === 'lista' && (
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-300 bg-slate-200/70 text-xs font-bold uppercase tracking-wider text-slate-600">
                  <tr>
                    <th scope="col" className="py-3 pl-6 pr-3">
                      N° Expediente
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Partes
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Etapa procesal
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Estado
                    </th>
                    <th scope="col" className="hidden px-3 py-3 2xl:table-cell">
                      Último movimiento
                    </th>
                    <th scope="col" className="py-3 pl-3 pr-6 text-right">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((e) => (
                    <FilaExpediente key={e.id} expediente={e} menuAbierto={menu?.expediente.id === e.id} onMenu={abrirMenu} />
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Grilla (y siempre en móvil) */}
          <ul className={cn('grid grid-cols-1 gap-3 bg-slate-50 p-3 sm:grid-cols-2 sm:gap-4 sm:p-4', vista === 'lista' ? 'md:hidden' : 'xl:grid-cols-3')}>
            {data.items.map((e) => (
              <TarjetaExpediente key={e.id} expediente={e} menuAbierto={menu?.expediente.id === e.id} onMenu={abrirMenu} />
            ))}
          </ul>

          <Paginacion data={data} onPagina={onPagina} />
        </>
      )}

      <MenuAcciones menu={menu} onCerrar={cerrarMenu} onVistaRapida={setVistaRapida} />
      <VistaRapida expediente={vistaRapida} onCerrar={cerrarVistaRapida} />
    </section>
  );
}

// ───────────────────────── Fila y tarjeta ─────────────────────────

function partes(e: ExpedienteResumen) {
  return {
    activa: e.partesPrincipales.find((p) => ROLES_ACTIVOS.includes(p.rol)),
    pasiva: e.partesPrincipales.find((p) => !ROLES_ACTIVOS.includes(p.rol)),
  };
}

type OnMenu = (e: ExpedienteResumen, boton: HTMLElement) => void;

function Acciones({ expediente: e, menuAbierto, onMenu }: { expediente: ExpedienteResumen; menuAbierto: boolean; onMenu: OnMenu }) {
  return (
    <div className="flex items-center justify-end gap-1.5">
      <Link href={`/expedientes/${e.codigo}`} className={cn(ui.btn, ui.btnSm, 'bg-sello-700 px-3 text-white shadow-sm hover:bg-sello-800')}>
        <Eye className="size-3.5" aria-hidden /> Ver
      </Link>
      <button
        type="button"
        onClick={(ev) => onMenu(e, ev.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={menuAbierto}
        aria-label={`Más opciones para ${e.codigo}`}
        className={cn(
          'grid size-8 place-items-center rounded-lg border transition',
          menuAbierto ? 'border-sello-600 bg-sello-50 text-sello-800' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100',
        )}
      >
        <MoreHorizontal className="size-4" />
      </button>
    </div>
  );
}

function FilaExpediente({ expediente: e, menuAbierto, onMenu }: { expediente: ExpedienteResumen; menuAbierto: boolean; onMenu: OnMenu }) {
  const { activa, pasiva } = partes(e);
  return (
    <tr className="border-b border-slate-200 align-top transition last:border-b-0 even:bg-slate-50 hover:bg-sello-50/60">
      <td className="py-4 pl-6 pr-3">
        <Link href={`/expedientes/${e.codigo}`} className="whitespace-nowrap font-mono text-[13px] font-bold text-sello-700 hover:underline">
          {e.codigo}
        </Link>
        <p className="mt-1 font-semibold text-slate-900">{e.materia}</p>
        <p className="text-xs text-slate-500">{e.organoJurisdiccional}</p>
      </td>
      <td className="max-w-56 px-3 py-4">
        {activa && <p className="truncate font-medium text-slate-800">{activa.nombreCompleto}</p>}
        {pasiva && (
          <p className="truncate text-slate-500">
            <span className="text-xs font-semibold text-slate-400">vs. </span>
            {pasiva.nombreCompleto}
          </p>
        )}
      </td>
      <td className="px-3 py-4">
        <EtapaMeter etapa={e.etapaActual} estado={e.estado} />
      </td>
      <td className="px-3 py-4">
        <EstadoBadge estado={e.estado} />
        {e.ultimaActuacion && (
          <p className="mt-1.5 whitespace-nowrap text-xs text-slate-500 2xl:hidden" title={e.ultimaActuacion.titulo}>
            Movimiento: <span className="font-semibold text-slate-700">{formatRelativo(e.ultimaActuacion.fecha)}</span>
          </p>
        )}
      </td>
      <td className="hidden max-w-52 px-3 py-4 2xl:table-cell">
        {e.ultimaActuacion ? (
          <>
            <p className="font-semibold text-slate-800" title={formatFechaHora(e.ultimaActuacion.fecha)}>
              {formatRelativo(e.ultimaActuacion.fecha)}
            </p>
            <p className="truncate text-xs text-slate-500" title={e.ultimaActuacion.titulo}>
              {e.ultimaActuacion.titulo}
            </p>
          </>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </td>
      <td className="py-4 pl-3 pr-6">
        <Acciones expediente={e} menuAbierto={menuAbierto} onMenu={onMenu} />
      </td>
    </tr>
  );
}

function TarjetaExpediente({ expediente: e, menuAbierto, onMenu }: { expediente: ExpedienteResumen; menuAbierto: boolean; onMenu: OnMenu }) {
  const { activa, pasiva } = partes(e);
  return (
    <li className="flex min-w-0 flex-col rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:border-sello-300 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <Link href={`/expedientes/${e.codigo}`} className="min-w-0 truncate font-mono text-xs font-bold text-sello-700 hover:underline">
          {e.codigo}
        </Link>
        <EstadoBadge estado={e.estado} size="sm" />
      </div>
      <p className="mt-2 font-semibold text-slate-900">{e.materia}</p>
      <p className="text-xs text-slate-500">{e.organoJurisdiccional}</p>
      {activa && (
        <p className="mt-2 line-clamp-2 text-sm text-slate-700">
          {activa.nombreCompleto}
          {pasiva && <span className="text-slate-400"> vs. </span>}
          {pasiva?.nombreCompleto}
        </p>
      )}
      <div className="mt-3 border-t border-slate-100 pt-3">
        <EtapaMeter etapa={e.etapaActual} estado={e.estado} />
        {e.ultimaActuacion && (
          <p className="mt-1.5 truncate text-xs text-slate-500" title={e.ultimaActuacion.titulo}>
            <span className="font-semibold text-slate-700">{formatRelativo(e.ultimaActuacion.fecha)}</span> · {e.ultimaActuacion.titulo}
          </p>
        )}
      </div>
      <div className="mt-auto pt-3">
        <Acciones expediente={e} menuAbierto={menuAbierto} onMenu={onMenu} />
      </div>
    </li>
  );
}

// ───────────────────────── Paginación ─────────────────────────

function paginas(actual: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const orden = [...new Set([1, total, actual - 1, actual, actual + 1])].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  return orden.flatMap((n, i) => (i > 0 && n - orden[i - 1] > 1 ? (['…', n] as const) : [n]));
}

function Paginacion({ data, onPagina }: { data: Paginado<ExpedienteResumen>; onPagina: (page: number) => void }) {
  const desde = (data.page - 1) * data.pageSize + 1;
  const hasta = desde + data.items.length - 1;
  const boton = 'grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-semibold transition disabled:pointer-events-none disabled:opacity-40';
  const neutro = 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100';

  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-6" aria-label="Paginación">
      <p className="text-sm text-slate-600">
        Mostrando{' '}
        <span className="font-semibold tabular-nums text-slate-900">
          {desde}–{hasta}
        </span>{' '}
        de <span className="font-semibold tabular-nums text-slate-900">{data.total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button type="button" disabled={data.page <= 1} onClick={() => onPagina(data.page - 1)} className={cn(boton, neutro)} aria-label="Página anterior">
          <ChevronLeft className="size-4" />
        </button>
        {paginas(data.page, data.totalPages).map((n, i) =>
          n === '…' ? (
            <span key={`e${i}`} className="px-1 text-slate-400">
              …
            </span>
          ) : (
            <button
              key={n}
              type="button"
              onClick={() => onPagina(n)}
              aria-current={n === data.page ? 'page' : undefined}
              aria-label={`Página ${n}`}
              className={cn(boton, n === data.page ? 'bg-sello-700 text-white shadow-sm' : neutro)}
            >
              {n}
            </button>
          ),
        )}
        <button
          type="button"
          disabled={data.page >= data.totalPages}
          onClick={() => onPagina(data.page + 1)}
          className={cn(boton, neutro)}
          aria-label="Página siguiente"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </nav>
  );
}

// ───────────────────────── Menú ⋯ ─────────────────────────

function MenuAcciones({
  menu,
  onCerrar,
  onVistaRapida,
}: {
  menu: MenuAbierto | null;
  onCerrar: () => void;
  onVistaRapida: (e: ExpedienteResumen) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [copiado, setCopiado] = useState(false);
  const mios = useMisExpedientes();

  useEffect(() => {
    if (!menu) return;
    const fuera = (ev: MouseEvent) => {
      const t = ev.target as HTMLElement;
      if (ref.current?.contains(t) || t.closest('[aria-haspopup="menu"]')) return;
      onCerrar();
    };
    const tecla = (ev: KeyboardEvent) => ev.key === 'Escape' && onCerrar();
    document.addEventListener('mousedown', fuera);
    window.addEventListener('keydown', tecla);
    window.addEventListener('scroll', onCerrar, { passive: true, capture: true });
    window.addEventListener('resize', onCerrar);
    return () => {
      document.removeEventListener('mousedown', fuera);
      window.removeEventListener('keydown', tecla);
      window.removeEventListener('scroll', onCerrar, { capture: true });
      window.removeEventListener('resize', onCerrar);
    };
  }, [menu, onCerrar]);

  const item =
    'flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 focus:bg-slate-100 focus:outline-none';

  return (
    <AnimatePresence>
      {menu && (
        <motion.div
          ref={ref}
          role="menu"
          aria-label={`Opciones de ${menu.expediente.codigo}`}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4, transition: { duration: 0.1 } }}
          style={{ top: menu.top, right: menu.right }}
          className="fixed z-50 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
        >
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={() => {
              onVistaRapida(menu.expediente);
              onCerrar();
            }}
          >
            <PanelTopOpen className="size-4 text-sello-700" aria-hidden /> Vista rápida
          </button>
          {mios.some((m) => m.codigo === menu.expediente.codigo) ? (
            <button type="button" role="menuitem" className={item} onClick={() => (quitarMiExpediente(menu.expediente.codigo), onCerrar())}>
              <BookmarkCheck className="size-4 text-sello-700" aria-hidden /> Quitar de mis expedientes
            </button>
          ) : (
            <button type="button" role="menuitem" className={item} onClick={() => (agregarMiExpediente(menu.expediente.codigo, 'activa'), onCerrar())}>
              <BookmarkPlus className="size-4 text-slate-500" aria-hidden /> Agregar a mis expedientes
            </button>
          )}
          <a role="menuitem" className={item} href={`/expedientes/${menu.expediente.codigo}`} target="_blank" rel="noopener" onClick={onCerrar}>
            <ExternalLink className="size-4 text-slate-500" aria-hidden /> Abrir en otra pestaña
          </a>
          <button
            type="button"
            role="menuitem"
            className={item}
            onClick={async () => {
              await navigator.clipboard.writeText(menu.expediente.codigo);
              setCopiado(true);
              setTimeout(() => {
                setCopiado(false);
                onCerrar();
              }, 700);
            }}
          >
            {copiado ? <Check className="size-4 text-emerald-600" aria-hidden /> : <Copy className="size-4 text-slate-500" aria-hidden />}
            {copiado ? 'Número copiado' : 'Copiar N° de expediente'}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ───────────────────────── Vista rápida (modal) ─────────────────────────

function VistaRapida({ expediente: e, onCerrar }: { expediente: ExpedienteResumen | null; onCerrar: () => void }) {
  const cerrarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!e) return;
    const previo = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cerrarRef.current?.focus();
    const tecla = (ev: KeyboardEvent) => ev.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', tecla);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', tecla);
      previo?.focus();
    };
  }, [e, onCerrar]);

  const dato = 'bg-white px-5 py-3.5 sm:px-6';
  const rotulo = 'text-xs font-medium uppercase tracking-wide text-slate-500';
  const valor = 'mt-0.5 text-sm font-semibold text-slate-900';

  return (
    <AnimatePresence>
      {e && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
          <motion.div className="absolute inset-0 bg-slate-900/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onCerrar} aria-hidden />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="vista-rapida-titulo"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24, transition: { duration: 0.15 } }}
            className="relative max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
          >
            <div className="relative bg-linear-to-br from-sello-950 via-sello-900 to-teal-800 px-5 py-5 text-white sm:px-6">
              <button
                ref={cerrarRef}
                type="button"
                onClick={onCerrar}
                className="absolute right-3 top-3 grid size-8 place-items-center rounded-lg text-sello-200 hover:bg-white/10 hover:text-white"
                aria-label="Cerrar vista rápida"
              >
                <X className="size-4" />
              </button>
              <p className="font-mono text-[13px] font-semibold text-sello-200">{e.codigo}</p>
              <h2 id="vista-rapida-titulo" className="mt-1 pr-8 font-display text-2xl font-bold">
                {e.materia}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <EstadoBadge estado={e.estado} />
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-white ring-1 ring-inset ring-white/20">
                  {ESPECIALIDAD_LABEL[e.especialidad]}
                </span>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-px bg-slate-200">
              {e.partesPrincipales.map((p) => (
                <div key={p.rol + p.nombreCompleto} className={dato}>
                  <dt className={rotulo}>{ROL_LABEL[p.rol]}</dt>
                  <dd className={valor}>{p.nombreCompleto}</dd>
                </div>
              ))}
              <div className={cn(dato, 'col-span-2')}>
                <dt className={rotulo}>Juzgado</dt>
                <dd className={valor}>{e.organoJurisdiccional}</dd>
              </div>
              <div className={dato}>
                <dt className={rotulo}>Fecha de inicio</dt>
                <dd className={valor}>{formatFecha(e.fechaInicio, { dateStyle: 'long' })}</dd>
              </div>
              <div className={dato}>
                <dt className={rotulo}>Actuaciones</dt>
                <dd className={valor}>{e.totalActuaciones}</dd>
              </div>
            </dl>

            <div className="space-y-4 px-5 py-4 sm:px-6">
              <div>
                <p className={cn(rotulo, 'mb-1.5')}>Etapa procesal</p>
                <EtapaMeter etapa={e.etapaActual} estado={e.estado} />
              </div>
              {e.ultimaActuacion && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className={rotulo}>Último movimiento · {formatRelativo(e.ultimaActuacion.fecha)}</p>
                  <p className="mt-0.5 text-sm font-medium text-slate-900">{e.ultimaActuacion.titulo}</p>
                  <p className="text-xs text-slate-500">{formatFechaHora(e.ultimaActuacion.fecha)}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 sm:px-6">
              <button type="button" onClick={onCerrar} className={cn(ui.btn, ui.btnSecondary)}>
                Cerrar
              </button>
              <Link href={`/expedientes/${e.codigo}`} className={cn(ui.btn, 'bg-sello-700 text-white shadow-sm hover:bg-sello-800')}>
                <Eye className="size-4" aria-hidden /> Abrir expediente
              </Link>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
