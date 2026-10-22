'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  Briefcase,
  ChevronRight,
  FolderSearch,
  History,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  Search,
  Settings,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { useAsyncResource } from '@/hooks/use-async-resource';
import { useMisExpedientes } from '@/hooks/use-mis-expedientes';
import { useRecientes } from '@/hooks/use-recientes';
import { obtenerNotificaciones } from '@/lib/api';
import { ESTADO_META, ESTADOS } from '@/lib/constants';
import { crearStoreLocal } from '@/lib/local-store';
import { Avatar } from '@/components/ui/avatar';
import { aplicarTema, usePerfil, usePreferenciasNotificacion, usePreferenciasSistema } from '@/lib/preferencias';
import { ui } from '@/lib/ui';
import { cn } from '@/lib/utils';
import { CommandPalette } from './command-palette';
import { NotificacionesMenu, PerfilMenu } from './header-menus';

const sidebarStore = crearStoreLocal<boolean>('expediente-digital:sidebar-colapsado', false);
const SIN_LEER: string[] = [];
const leidasStore = crearStoreLocal<string[]>('expediente-digital:notificaciones-leidas', SIN_LEER);

type Menu = 'notificaciones' | 'perfil' | null;

export function AppShell({ children }: { children: React.ReactNode }) {
  const colapsado = sidebarStore.usar();
  const [menuMovil, setMenuMovil] = useState(false);
  const [paleta, setPaleta] = useState(false);
  const [menu, setMenu] = useState<Menu>(null);
  const cerrarMenuMovil = useCallback(() => setMenuMovil(false), []);
  const cerrarMenu = useCallback(() => setMenu(null), []);

  const notificaciones = useAsyncResource('notificaciones', obtenerNotificaciones);
  const leidas = leidasStore.usar();
  const prefNotif = usePreferenciasNotificacion();
  const lista =
    notificaciones.status === 'success'
      ? notificaciones.data.filter((n) => prefNotif[n.tipo].app)
      : notificaciones.status === 'error'
        ? []
        : null;
  const pendientes = lista?.filter((n) => !leidas.includes(n.id)).length ?? 0;

  const leer = useCallback((id: string) => leidasStore.escribir((prev) => (prev.includes(id) ? prev : [...prev, id])), []);
  const leerTodas = useCallback(() => leidasStore.escribir((prev) => [...new Set([...prev, ...(lista ?? []).map((n) => n.id)])]), [lista]);

  const router = useRouter();
  const pathname = usePathname();
  const sistema = usePreferenciasSistema();

  // Tema: se aplica al cambiar la preferencia y, en modo "sistema", al cambiar el del equipo.
  useEffect(() => {
    aplicarTema(sistema.tema);
    if (sistema.tema !== 'sistema') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onCambio = () => aplicarTema('sistema');
    mq.addEventListener('change', onCambio);
    return () => mq.removeEventListener('change', onCambio);
  }, [sistema.tema]);

  // Vista predeterminada: solo al entrar a la plataforma (una vez por sesión del navegador).
  useEffect(() => {
    try {
      if (sessionStorage.getItem('expediente-digital:inicio-aplicado')) return;
      sessionStorage.setItem('expediente-digital:inicio-aplicado', '1');
    } catch {
      return;
    }
    if (pathname === '/' && sistema.inicio !== '/' && !window.location.search) router.replace(sistema.inicio);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo en el primer montaje
  }, []);

  // Ctrl/⌘ + K abre la búsqueda rápida desde cualquier pantalla.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaleta((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!menuMovil) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && cerrarMenuMovil();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuMovil, cerrarMenuMovil]);

  const abrirNotificaciones = () => {
    setMenuMovil(false);
    setMenu('notificaciones');
  };

  return (
    <div className="min-h-dvh lg:flex">
      {/* Escritorio: barra lateral fija y colapsable */}
      <aside
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-black/20 bg-sello-950 text-slate-300 transition-[width] duration-200 lg:flex',
          colapsado ? 'w-[76px]' : 'w-64',
        )}
        aria-label="Navegación principal"
      >
        <SidebarContenido colapsado={colapsado} pendientes={pendientes} onNotificaciones={abrirNotificaciones} />
        <div className="space-y-1 border-t border-white/10 p-3">
          <UsuarioSidebar colapsado={colapsado} />
          <button
            type="button"
            onClick={() => sidebarStore.escribir(!colapsado)}
            className={cn(
              ui.btn,
              'h-9 w-full justify-start px-2.5 text-xs font-medium text-sello-200/70 hover:bg-white/10 hover:text-white',
              colapsado && 'justify-center',
            )}
            aria-label={colapsado ? 'Expandir barra lateral' : 'Contraer barra lateral'}
            title={colapsado ? 'Expandir barra lateral' : undefined}
          >
            {colapsado ? <PanelLeftOpen className="size-4" aria-hidden /> : <PanelLeftClose className="size-4" aria-hidden />}
            {!colapsado && 'Contraer menú'}
          </button>
        </div>
      </aside>

      {/* Móvil: la misma barra como panel deslizable */}
      <AnimatePresence>
        {menuMovil && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-slate-900/50 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={cerrarMenuMovil}
              aria-hidden
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Navegación principal"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-sello-950 text-slate-300 shadow-xl lg:hidden"
            >
              <button
                type="button"
                onClick={cerrarMenuMovil}
                className={cn(ui.iconBtn, 'absolute right-3 top-3.5 text-slate-400 hover:bg-white/10 hover:text-white')}
                aria-label="Cerrar menú"
              >
                <X className="size-4" />
              </button>
              <SidebarContenido colapsado={false} pendientes={pendientes} onNotificaciones={abrirNotificaciones} onNavegar={cerrarMenuMovil} />
              <div className="border-t border-white/10 p-3">
                <UsuarioSidebar colapsado={false} />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 shadow-xs backdrop-blur supports-[backdrop-filter]:bg-white/85">
          <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
            <button type="button" onClick={() => setMenuMovil(true)} className={cn(ui.iconBtn, '-ml-1.5 lg:hidden')} aria-label="Abrir menú">
              <Menu className="size-5" />
            </button>
            <Ruta />
            <button
              type="button"
              onClick={() => setPaleta(true)}
              className="hidden h-10 w-72 items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-500 transition hover:border-slate-400 hover:bg-white md:flex"
            >
              <Search className="size-4" aria-hidden />
              <span className="flex-1 text-left">Buscar expediente…</span>
              <kbd className={ui.kbd}>Ctrl K</kbd>
            </button>
            <button type="button" onClick={() => setPaleta(true)} className={cn(ui.iconBtn, 'md:hidden')} aria-label="Buscar expediente">
              <Search className="size-5" />
            </button>
            <NotificacionesMenu
              notificaciones={lista}
              leidas={leidas}
              abierto={menu === 'notificaciones'}
              onAlternar={() => setMenu((m) => (m === 'notificaciones' ? null : 'notificaciones'))}
              onCerrar={cerrarMenu}
              onLeer={leer}
              onLeerTodas={leerTodas}
            />
            <span className="hidden h-8 w-px bg-slate-200 sm:block" aria-hidden />
            <PerfilMenu
              abierto={menu === 'perfil'}
              onAlternar={() => setMenu((m) => (m === 'perfil' ? null : 'perfil'))}
              onCerrar={cerrarMenu}
              onBuscar={() => setPaleta(true)}
              onContraerMenu={() => sidebarStore.escribir(!colapsado)}
              colapsado={colapsado}
            />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pt-8">{children}</main>
      </div>

      <CommandPalette abierto={paleta} onCerrar={() => setPaleta(false)} />
    </div>
  );
}

// ───────────────────────── Barra lateral ─────────────────────────

function SidebarContenido({
  colapsado,
  pendientes,
  onNotificaciones,
  onNavegar,
}: {
  colapsado: boolean;
  pendientes: number;
  onNotificaciones: () => void;
  onNavegar?: () => void;
}) {
  const pathname = usePathname();
  const recientes = useRecientes();
  const misExpedientes = useMisExpedientes();

  return (
    <>
      <Link
        href="/"
        onClick={onNavegar}
        className={cn('flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-4', colapsado && 'justify-center px-0')}
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-sello-400 to-sello-700 text-white shadow-lg shadow-black/30">
          <Scale className="size-5" aria-hidden />
        </span>
        {!colapsado && (
          <span className="min-w-0 leading-tight">
            <span className="block font-display text-base font-bold text-white">Expediente Digital</span>
            <span className="block text-xs text-sello-200/70">Sistema de gestión judicial</span>
          </span>
        )}
      </Link>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        <div className="space-y-1">
          {!colapsado && <p className={cn(ui.sectionLabel, 'mb-2 px-2.5 text-sello-200/50')}>Principal</p>}
          <NavItem
            href="/"
            icon={FolderSearch}
            label="Consulta de expedientes"
            activo={pathname === '/' || pathname.startsWith('/expedientes/')}
            colapsado={colapsado}
            onClick={onNavegar}
          />
          <NavItem
            href="/mis-expedientes"
            icon={Briefcase}
            label="Mis expedientes"
            activo={pathname === '/mis-expedientes'}
            colapsado={colapsado}
            onClick={onNavegar}
            contador={misExpedientes.length}
          />
          <NavItem href="/reportes" icon={BarChart3} label="Reportes" activo={pathname === '/reportes'} colapsado={colapsado} onClick={onNavegar} />
          <button
            type="button"
            onClick={onNotificaciones}
            title={colapsado ? 'Notificaciones' : undefined}
            className={cn(
              'group relative flex h-10 w-full items-center gap-3 rounded-lg px-2.5 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white',
              colapsado && 'justify-center px-0',
            )}
          >
            <Bell className="size-[18px] shrink-0 text-sello-200/60 transition-colors group-hover:text-sello-300" aria-hidden />
            {colapsado ? <span className="sr-only">Notificaciones</span> : 'Notificaciones'}
            {pendientes > 0 && (
              <span
                className={cn(
                  'grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white',
                  colapsado ? 'absolute right-2 top-1' : 'ml-auto',
                )}
              >
                {pendientes}
              </span>
            )}
          </button>
        </div>

        <div>
          {!colapsado && <p className={cn(ui.sectionLabel, 'mb-2 px-2.5 text-sello-200/50')}>Por estado</p>}
          {colapsado && <div className="mx-auto mb-2 h-px w-8 bg-white/10" aria-hidden />}
          <Suspense fallback={null}>
            <EstadoLinks colapsado={colapsado} onNavegar={onNavegar} />
          </Suspense>
        </div>

        {!colapsado && recientes.length > 0 && (
          <div>
            <p className={cn(ui.sectionLabel, 'mb-2 flex items-center gap-1.5 px-2.5 text-sello-200/50')}>
              <History className="size-3.5" aria-hidden /> Vistos recientemente
            </p>
            <ul className="space-y-0.5">
              {recientes.map((r) => {
                const activo = pathname === `/expedientes/${r.codigo}`;
                return (
                  <li key={r.codigo}>
                    <Link
                      href={`/expedientes/${r.codigo}`}
                      onClick={onNavegar}
                      aria-current={activo ? 'page' : undefined}
                      className={cn('flex items-start gap-2.5 rounded-lg px-2.5 py-2 transition', activo ? 'bg-white/10' : 'hover:bg-white/5')}
                    >
                      <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', ESTADO_META[r.estado].dot)} aria-hidden />
                      <span className="min-w-0">
                        <span className={cn('block truncate font-mono text-[11px]', activo ? 'text-sello-300' : 'text-sello-200/50')}>{r.codigo}</span>
                        <span className="block truncate text-[13px] font-medium text-slate-200">{r.materia}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>

      <div className="space-y-3 px-3 pb-3">
        {!colapsado && (
          <p className="rounded-lg border border-amber-400/25 bg-amber-400/10 px-3 py-2 text-xs leading-snug text-amber-200">
            Entorno de demostración. Los expedientes y personas son ficticios.
          </p>
        )}
        <NavItem
          href="/configuracion"
          icon={Settings}
          label="Configuración"
          activo={pathname === '/configuracion'}
          colapsado={colapsado}
          onClick={onNavegar}
        />
      </div>
    </>
  );
}

function UsuarioSidebar({ colapsado }: { colapsado: boolean }) {
  const perfil = usePerfil();
  return (
    <Link
      href="/configuracion"
      className={cn('flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-white/5', colapsado && 'justify-center px-0')}
      title={colapsado ? perfil.nombre : 'Ver mi perfil'}
    >
      <Avatar perfil={perfil} className="size-9 text-xs ring-2 ring-sello-400/40" punto />
      {!colapsado && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-semibold text-white">{perfil.nombre}</span>
          <span className="block truncate text-xs text-sello-200/60">Abogado · Reg. {perfil.colegiatura}</span>
        </span>
      )}
    </Link>
  );
}


function EstadoLinks({ colapsado, onNavegar }: { colapsado: boolean; onNavegar?: () => void }) {
  const pathname = usePathname();
  const estadoActual = useSearchParams().get('estado');

  return (
    <ul className="space-y-0.5">
      {ESTADOS.map((e) => {
        const meta = ESTADO_META[e];
        const activo = pathname === '/' && estadoActual === e;
        return (
          <li key={e}>
            <Link
              href={activo ? '/' : `/?estado=${e}`}
              onClick={onNavegar}
              aria-current={activo ? 'page' : undefined}
              title={colapsado ? meta.label : undefined}
              className={cn(
                'flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition',
                activo ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white',
                colapsado && 'justify-center px-0',
              )}
            >
              <span className={cn('size-2.5 shrink-0 rounded-full ring-2 ring-sello-950', meta.dot)} aria-hidden />
              {colapsado ? <span className="sr-only">{meta.label}</span> : meta.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function NavItem({
  href,
  icon: Icon,
  label,
  activo,
  colapsado,
  onClick,
  contador,
}: {
  href: string;
  icon: typeof Search;
  label: string;
  activo: boolean;
  colapsado: boolean;
  onClick?: () => void;
  contador?: number;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={activo ? 'page' : undefined}
      title={colapsado ? label : undefined}
      className={cn(
        'group relative flex h-10 items-center gap-3 rounded-lg px-2.5 text-sm font-semibold transition',
        activo ? 'bg-sello-600 text-white shadow-md shadow-black/30' : 'text-slate-300 hover:bg-white/10 hover:text-white',
        colapsado && 'justify-center px-0',
      )}
    >
      <Icon className={cn('size-[18px] shrink-0 transition-colors', activo ? 'text-white' : 'text-sello-200/60 group-hover:text-sello-300')} aria-hidden />
      {colapsado ? <span className="sr-only">{label}</span> : label}
      {!colapsado && contador !== undefined && contador > 0 && (
        <span className={cn('ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums', activo ? 'bg-white/20 text-white' : 'bg-white/10 text-sello-100')}>
          {contador}
        </span>
      )}
    </Link>
  );
}

// ───────────────────────── Ruta (breadcrumb) ─────────────────────────

const TITULOS: Record<string, string> = {
  '/': 'Consulta de expedientes',
  '/mis-expedientes': 'Mis expedientes',
  '/reportes': 'Reportes',
  '/configuracion': 'Configuración',
};

function Ruta() {
  const pathname = usePathname();
  const codigo = pathname.startsWith('/expedientes/') ? decodeURIComponent(pathname.split('/')[2] ?? '') : null;
  if (!codigo) {
    return (
      <nav aria-label="Ruta" className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">{TITULOS[pathname] ?? 'Expediente Digital'}</p>
      </nav>
    );
  }

  return (
    <nav aria-label="Ruta" className="min-w-0 flex-1">
      <ol className="flex items-center gap-1.5 text-sm">
        <li className={cn(codigo && 'hidden sm:block')}>
          {codigo ? (
            <Link href="/" className="font-medium text-slate-500 hover:text-slate-900">
              Consulta de expedientes
            </Link>
          ) : (
            <span className="font-semibold text-slate-900">Consulta de expedientes</span>
          )}
        </li>
        {codigo && (
          <>
            <li aria-hidden className="hidden text-slate-300 sm:block">
              <ChevronRight className="size-4" />
            </li>
            <li className="min-w-0 truncate font-mono text-[13px] font-semibold text-slate-900" aria-current="page">
              {codigo}
            </li>
          </>
        )}
      </ol>
    </nav>
  );
}
