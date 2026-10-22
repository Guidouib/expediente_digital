'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bell,
  Briefcase,
  CalendarClock,
  CheckCheck,
  ChevronDown,
  FileSignature,
  History,
  PanelLeftClose,
  Search,
  Trash2,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { limpiarRecientes, useRecientes } from '@/hooks/use-recientes';
import { usePerfil } from '@/lib/preferencias';
import type { Notificacion, TipoNotificacion } from '@/lib/notificaciones';
import { cn, formatFechaHora, formatRelativo } from '@/lib/utils';
import { Avatar } from '@/components/ui/avatar';

/** Cierra un menú desplegable con clic fuera o Esc. */
function useCerrarFuera(abierto: boolean, onCerrar: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const onClick = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && onCerrar();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    document.addEventListener('mousedown', onClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [abierto, onCerrar]);
  return ref;
}

const panel = 'absolute right-0 top-full z-50 mt-2 origin-top-right overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl';

const TIPO: Record<TipoNotificacion, { icon: LucideIcon; tono: string; etiqueta: string }> = {
  audiencia: { icon: CalendarClock, tono: 'bg-sky-100 text-sky-700', etiqueta: 'Audiencia próxima' },
  observacion: { icon: AlertTriangle, tono: 'bg-amber-100 text-amber-700', etiqueta: 'Observación' },
  resolucion: { icon: FileSignature, tono: 'bg-indigo-100 text-indigo-700', etiqueta: 'Nueva resolución' },
};

// ───────────────────────── Notificaciones ─────────────────────────

export function NotificacionesMenu({
  notificaciones,
  leidas,
  abierto,
  onAlternar,
  onCerrar,
  onLeer,
  onLeerTodas,
}: {
  notificaciones: Notificacion[] | null;
  leidas: string[];
  abierto: boolean;
  onAlternar: () => void;
  onCerrar: () => void;
  onLeer: (id: string) => void;
  onLeerTodas: () => void;
}) {
  const ref = useCerrarFuera(abierto, onCerrar);
  const pendientes = notificaciones?.filter((n) => !leidas.includes(n.id)).length ?? 0;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={onAlternar}
        aria-expanded={abierto}
        aria-haspopup="true"
        aria-label={pendientes ? `Notificaciones: ${pendientes} sin leer` : 'Notificaciones'}
        className="relative grid size-10 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
      >
        <Bell className="size-5" aria-hidden />
        {pendientes > 0 && (
          <span className="absolute right-1 top-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
            {pendientes}
          </span>
        )}
      </button>

      <AnimatePresence>
        {abierto && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
            className={cn(panel, 'w-[min(24rem,calc(100vw-2rem))]')}
            role="dialog"
            aria-label="Notificaciones"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
              <p className="flex items-center gap-2 font-semibold text-slate-900">
                Notificaciones
                {pendientes > 0 && (
                  <span className="whitespace-nowrap rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-700">{pendientes} nuevas</span>
                )}
              </p>
              {pendientes > 0 && (
                <button
                  type="button"
                  onClick={onLeerTodas}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-sello-700 hover:underline"
                >
                  <CheckCheck className="size-3.5" aria-hidden /> Marcar leídas
                </button>
              )}
            </div>

            <ul className="max-h-[min(26rem,70vh)] divide-y divide-slate-100 overflow-y-auto">
              {notificaciones === null && <li className="px-4 py-8 text-center text-sm text-slate-500">Cargando…</li>}
              {notificaciones?.length === 0 && (
                <li className="px-4 py-10 text-center">
                  <Bell className="mx-auto size-6 text-slate-300" aria-hidden />
                  <p className="mt-2 text-sm font-medium text-slate-700">No hay avisos procesales</p>
                  <p className="text-xs text-slate-500">Aquí verá audiencias próximas, observaciones y nuevas resoluciones.</p>
                </li>
              )}
              {notificaciones?.map((n) => {
                const t = TIPO[n.tipo];
                const nueva = !leidas.includes(n.id);
                return (
                  <li key={n.id}>
                    <Link
                      href={`/expedientes/${n.codigo}`}
                      onClick={() => {
                        onLeer(n.id);
                        onCerrar();
                      }}
                      className={cn('flex gap-3 px-4 py-3 transition hover:bg-slate-50', nueva && 'bg-sello-50/40')}
                    >
                      <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', t.tono)}>
                        <t.icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-500">{t.etiqueta}</span>
                          <span className="shrink-0 text-xs text-slate-400" title={formatFechaHora(n.fecha)}>
                            {formatRelativo(n.fecha)}
                          </span>
                        </span>
                        <span className={cn('block text-sm leading-snug', nueva ? 'font-semibold text-slate-900' : 'text-slate-700')}>{n.titulo}</span>
                        <span className="block truncate font-mono text-[11px] text-slate-500">
                          {n.codigo} · {n.materia}
                        </span>
                      </span>
                      {nueva && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-red-500" aria-label="Sin leer" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ───────────────────────── Perfil ─────────────────────────

export function PerfilMenu({
  abierto,
  onAlternar,
  onCerrar,
  onBuscar,
  onContraerMenu,
  colapsado,
}: {
  abierto: boolean;
  onAlternar: () => void;
  onCerrar: () => void;
  onBuscar: () => void;
  onContraerMenu: () => void;
  colapsado: boolean;
}) {
  const ref = useCerrarFuera(abierto, onCerrar);
  const recientes = useRecientes();
  const perfil = usePerfil();
  const item = 'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 disabled:hover:bg-transparent';

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={onAlternar}
        aria-expanded={abierto}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition hover:bg-slate-100"
      >
        <Avatar perfil={perfil} className="size-8 text-xs ring-2 ring-sello-100" />
        <span className="hidden text-left leading-tight lg:block">
          <span className="block text-sm font-semibold text-slate-900">{perfil.nombre}</span>
          <span className="block text-[11px] text-slate-500">Abogado · Reg. {perfil.colegiatura}</span>
        </span>
        <ChevronDown className={cn('hidden size-4 text-slate-400 transition-transform lg:block', abierto && 'rotate-180')} aria-hidden />
      </button>

      <AnimatePresence>
        {abierto && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
            className={cn(panel, 'w-64 p-1.5')}
          >
            <div className="mb-1 flex items-center gap-3 rounded-lg bg-sello-950 px-3 py-3 text-white">
              <Avatar perfil={perfil} className="size-10 text-sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{perfil.nombre}</p>
                <p className="truncate text-xs text-sello-200">{perfil.correo}</p>
              </div>
            </div>
            <Link href="/configuracion" role="menuitem" className={item} onClick={onCerrar}>
              <UserRound className="size-4 text-slate-500" aria-hidden /> Mi perfil y configuración
            </Link>
            <Link href="/mis-expedientes" role="menuitem" className={item} onClick={onCerrar}>
              <Briefcase className="size-4 text-slate-500" aria-hidden /> Mis expedientes
            </Link>
            <button type="button" role="menuitem" className={item} onClick={() => (onCerrar(), onBuscar())}>
              <Search className="size-4 text-slate-500" aria-hidden /> Ir a un expediente
              <kbd className="ml-auto rounded border border-slate-300 bg-slate-50 px-1.5 font-mono text-[10px] text-slate-500">Ctrl K</kbd>
            </button>
            <button type="button" role="menuitem" className={cn(item, 'hidden lg:flex')} onClick={() => (onCerrar(), onContraerMenu())}>
              <PanelLeftClose className="size-4 text-slate-500" aria-hidden /> {colapsado ? 'Expandir menú lateral' : 'Contraer menú lateral'}
            </button>
            <div className="my-1 h-px bg-slate-200" />
            <p className="flex items-center gap-1.5 px-3 pb-1 pt-1.5 text-xs text-slate-500">
              <History className="size-3.5" aria-hidden /> {recientes.length} {recientes.length === 1 ? 'expediente visto' : 'expedientes vistos'} en este equipo
            </p>
            <button
              type="button"
              role="menuitem"
              disabled={recientes.length === 0}
              className={cn(item, 'text-red-700 hover:bg-red-50 hover:text-red-800')}
              onClick={() => (limpiarRecientes(), onCerrar())}
            >
              <Trash2 className="size-4" aria-hidden /> Borrar historial de vistos
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
