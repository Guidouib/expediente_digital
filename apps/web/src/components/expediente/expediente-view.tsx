'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, BookmarkCheck, BookmarkPlus, CalendarClock, Check, Copy, FileStack, Hash, ListChecks, Sparkles, Timer, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CodigoAnatomia } from '@/components/ui/codigo-anatomia';
import { EstadoBadge } from '@/components/ui/estado-badge';
import { useJusticiaBot } from '@/hooks/use-justicia-bot';
import { agregarMiExpediente, quitarMiExpediente, useMisExpedientes } from '@/hooks/use-mis-expedientes';
import { registrarReciente } from '@/hooks/use-recientes';
import { ESPECIALIDAD_LABEL, ETAPAS, ETAPA_INDEX, ROL_LABEL, ROLES_ACTIVOS, ROLES_PASIVOS } from '@/lib/constants';
import type { Actuacion, Anexo, EstadoExpediente, EtapaProcesal, ExpedienteDetalle, ParteProcesal } from '@/lib/types';
import { ui } from '@/lib/ui';
import { cn, diasEntre, formatFecha, formatMoneda, formatRelativo } from '@/lib/utils';
import { AnexosList } from './anexos-list';
import { DocumentoVisor, type DocumentoAbierto } from './documento-visor';
import { InteropPanel } from './interop-panel';
import { JusticiaBotDrawer } from './justicia-bot';
import { PartesProcesales } from './partes-procesales';
import { Timeline } from './timeline';

type Tab = 'actuaciones' | 'partes' | 'anexos';

export function ExpedienteView({ expediente: e }: { expediente: ExpedienteDetalle }) {
  const [tab, setTab] = useState<Tab>('actuaciones');
  const [botAbierto, setBotAbierto] = useState(false);
  const [parteId, setParteId] = useState(e.partes[0]?.id ?? '');
  const [copiado, setCopiado] = useState(false);
  const interopRef = useRef<HTMLDivElement>(null);
  const bot = useJusticiaBot(e);
  const enMiCartera = useMisExpedientes().some((m) => m.codigo === e.codigo);

  useEffect(() => {
    registrarReciente({ codigo: e.codigo, materia: e.materia, estado: e.estado });
  }, [e.codigo, e.materia, e.estado]);

  const [documento, setDocumento] = useState<DocumentoAbierto | null>(null);
  const cerrarVisor = useCallback(() => setDocumento(null), []);
  const ver = (anexo: Anexo, actuacion: Actuacion) => setDocumento({ anexo, actuacion });

  /** Resumir abre el asistente con la síntesis de la actuación. */
  const resumir = (actuacion: Actuacion) => {
    setDocumento(null);
    bot.resumir(actuacion);
    setBotAbierto(true);
  };

  const verFicha = (id: string) => {
    setParteId(id);
    interopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const copiar = async () => {
    await navigator.clipboard.writeText(e.codigo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1800);
  };

  const [ahora] = useState(() => Date.now());
  const fin = e.fechaConclusion ?? new Date(ahora).toISOString();
  const proxima = e.actuaciones
    .filter((a) => new Date(a.fecha).getTime() > ahora)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))[0];

  const activas = e.partes.filter((p) => ROLES_ACTIVOS.includes(p.rol));
  const pasivas = e.partes.filter((p) => ROLES_PASIVOS.includes(p.rol));

  const ficha: { label: string; valor: React.ReactNode; mono?: boolean }[] = [
    { label: rotuloPartes(activas, 'Demandante'), valor: nombresPartes(activas) },
    { label: rotuloPartes(pasivas, 'Demandado'), valor: nombresPartes(pasivas) },
    { label: 'Juzgado', valor: e.organoJurisdiccional },
    { label: 'Juez', valor: e.juez ?? '—' },
    { label: 'Especialidad', valor: ESPECIALIDAD_LABEL[e.especialidad] },
    { label: 'Especialista legal', valor: e.secretario ?? '—' },
    { label: 'Fecha de inicio', valor: formatFecha(e.fechaInicio, { dateStyle: 'long' }) },
    e.montoPretension != null
      ? { label: 'Monto de la pretensión', valor: formatMoneda(e.montoPretension), mono: true }
      : { label: 'Conclusión', valor: e.fechaConclusion ? formatFecha(e.fechaConclusion, { dateStyle: 'long' }) : 'En curso' },
  ];

  const indicadores: { label: string; valor: string; sub: string; icon: LucideIcon; tono: Tono }[] = [
    {
      label: 'Días de proceso',
      valor: String(diasEntre(e.fechaInicio, fin)),
      sub: e.fechaConclusion ? 'Hasta la conclusión' : 'Desde el inicio',
      icon: Timer,
      tono: 'azul',
    },
    {
      label: 'Actuaciones',
      valor: String(e.totalActuaciones),
      sub: e.ultimaActuacion ? `Última ${formatRelativo(e.ultimaActuacion.fecha)}` : 'Sin movimientos',
      icon: ListChecks,
      tono: 'indigo',
    },
    { label: 'Documentos', valor: String(e.anexos.length), sub: 'Disponibles para ver y descargar', icon: FileStack, tono: 'esmeralda' },
    {
      label: 'Próxima diligencia',
      valor: proxima ? formatFecha(proxima.fecha, { day: 'numeric', month: 'short' }).replace('.', '') : '—',
      sub: proxima ? `${proxima.titulo} · ${formatRelativo(proxima.fecha)}` : 'Ninguna programada',
      icon: CalendarClock,
      tono: 'ambar',
    },
  ];

  const tabs: { id: Tab; label: string; cuenta: number }[] = [
    { id: 'actuaciones', label: 'Actuaciones', cuenta: e.actuaciones.length },
    { id: 'partes', label: 'Partes procesales', cuenta: e.partes.length },
    { id: 'anexos', label: 'Anexos', cuenta: e.anexos.length },
  ];

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft className="size-4" aria-hidden /> Volver a la consulta
      </Link>

      {/* ── Ficha técnica ── */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md"
        aria-labelledby="titulo-expediente"
      >
        <div className="relative overflow-hidden bg-linear-to-br from-sello-950 via-sello-900 to-teal-800 px-5 py-6 text-white sm:px-7 sm:py-7">
          {/* Halo decorativo */}
          <span aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-sello-500/20 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 font-mono text-[13px] font-semibold text-white ring-1 ring-inset ring-white/15">
                  <Hash className="size-3.5 text-sello-300" aria-hidden />
                  {e.codigo}
                </span>
                <button
                  type="button"
                  onClick={copiar}
                  className="grid size-8 place-items-center rounded-lg text-sello-200 transition hover:bg-white/10 hover:text-white"
                  aria-label={copiado ? 'Código copiado' : 'Copiar número de expediente'}
                >
                  {copiado ? <Check className="size-4 text-emerald-300" /> : <Copy className="size-4" />}
                </button>
                <EstadoBadge estado={e.estado} />
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-sello-300">
                Expediente {ESPECIALIDAD_LABEL[e.especialidad].toLowerCase()} · {e.organoJurisdiccional}
              </p>
              <h1 id="titulo-expediente" className="mt-1 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {e.materia}
              </h1>
              {e.sumilla && <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-sello-100/90">{e.sumilla}</p>}
            </div>

            <div className="flex flex-wrap gap-2 lg:self-start">
              <button
                type="button"
                onClick={() => (enMiCartera ? quitarMiExpediente(e.codigo) : agregarMiExpediente(e.codigo, 'activa'))}
                aria-pressed={enMiCartera}
                className={cn(
                  ui.btn,
                  enMiCartera ? 'bg-white text-sello-800 shadow-md hover:bg-sello-50' : 'border border-white/30 bg-white/10 text-white hover:bg-white/20',
                )}
                title={enMiCartera ? 'Quitar de Mis expedientes' : 'Agregar a Mis expedientes'}
              >
                {enMiCartera ? <BookmarkCheck className="size-4" aria-hidden /> : <BookmarkPlus className="size-4" aria-hidden />}
                {enMiCartera ? 'En mis expedientes' : 'Agregar a mis expedientes'}
              </button>
              <button
                type="button"
                onClick={() => setBotAbierto(true)}
                className={cn(ui.btn, 'bg-violet-600 text-white shadow-lg shadow-violet-950/40 hover:bg-violet-500')}
              >
                <Sparkles className="size-4" aria-hidden /> Consultar a JusticiaBot
              </button>
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-px bg-slate-200 lg:grid-cols-4">
          {ficha.map((f) => (
            <div key={f.label} className="min-w-0 bg-white px-4 py-3.5 sm:px-6 sm:py-4">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{f.label}</dt>
              <dd className={cn('mt-1 break-words text-[13px] font-semibold leading-snug text-slate-900 sm:text-sm', f.mono && 'font-mono')}>{f.valor}</dd>
            </div>
          ))}
        </dl>

        <div className="border-t border-slate-200 bg-slate-50 px-5 py-5 sm:px-6">
          <EtapasProgreso etapaActual={e.etapaActual} estado={e.estado} />
          <details className="group mt-5 rounded-lg border border-slate-200 bg-white [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-2.5 text-sm font-medium text-slate-700">
              Cómo leer el número de expediente
              <span className="text-xs text-slate-400 group-open:hidden">Mostrar</span>
              <span className="hidden text-xs text-slate-400 group-open:inline">Ocultar</span>
            </summary>
            <div className="border-t border-slate-200 bg-white px-4 py-4">
              <CodigoAnatomia codigo={e.codigo} />
            </div>
          </details>
        </div>
      </motion.section>

      {/* ── Indicadores ── */}
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {indicadores.map((r) => {
          const t = TONOS[r.tono];
          return (
            <li key={r.label} className={cn('rounded-xl border p-4 shadow-sm sm:p-5', t.tarjeta)}>
              <div className="flex items-start justify-between gap-2">
                <p className={cn('text-sm font-semibold', t.rotulo)}>{r.label}</p>
                <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', t.icono)}>
                  <r.icon className="size-[18px]" aria-hidden />
                </span>
              </div>
              <p className={cn('mt-1 text-3xl font-bold tabular-nums', t.valor)}>{r.valor}</p>
              <p className="mt-1 truncate text-xs text-slate-600" title={r.sub}>
                {r.sub}
              </p>
            </li>
          );
        })}
      </ul>

      {/* ── Contenido + interoperabilidad ── */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className={cn(ui.card, 'min-w-0 overflow-hidden')} aria-label="Contenido del expediente">
          <div className="overflow-x-auto border-b border-slate-200 bg-slate-50 px-2 sm:px-4" role="tablist" aria-label="Secciones del expediente">
            <div className="flex min-w-max">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-selected={tab === t.id}
                  aria-controls={`panel-${t.id}`}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    'relative flex items-center gap-2 px-3 py-4 text-sm font-semibold transition sm:px-4',
                    tab === t.id ? 'text-sello-800' : 'text-slate-500 hover:text-slate-900',
                  )}
                >
                  {t.label}
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs tabular-nums',
                      tab === t.id ? 'bg-sello-100 text-sello-800' : 'bg-slate-100 text-slate-600',
                    )}
                  >
                    {t.cuenta}
                  </span>
                  {tab === t.id && <motion.span layoutId="tab-indicador" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-sello-700" />}
                </button>
              ))}
            </div>
          </div>

          <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className={ui.cardBody}>
            {tab === 'actuaciones' && <Timeline actuaciones={e.actuaciones} anexos={e.anexos} onVer={ver} onResumir={resumir} />}
            {tab === 'partes' && <PartesProcesales partes={e.partes} onVerFicha={verFicha} />}
            {tab === 'anexos' && <AnexosList anexos={e.anexos} actuaciones={e.actuaciones} onVer={ver} onResumir={resumir} />}
          </div>
        </section>

        <aside ref={interopRef} className="min-w-0 scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <InteropPanel expediente={e} parteId={parteId} onParteChange={setParteId} />
        </aside>
      </div>

      <DocumentoVisor documento={documento} onCerrar={cerrarVisor} onResumir={resumir} />

      <JusticiaBotDrawer
        bot={bot}
        codigo={e.codigo}
        abierto={botAbierto}
        onAbrir={() => setBotAbierto(true)}
        onCerrar={() => setBotAbierto(false)}
      />

    </div>
  );
}

function rotuloPartes(partes: ParteProcesal[], porDefecto: string): string {
  return partes[0] ? ROL_LABEL[partes[0].rol] : porDefecto;
}

function nombresPartes(partes: ParteProcesal[]): React.ReactNode {
  if (partes.length === 0) return '—';
  return (
    <>
      {partes[0].nombreCompleto}
      {partes.length > 1 && <span className="ml-1 font-normal text-slate-500">y {partes.length - 1} más</span>}
    </>
  );
}

// ───────────────────────── Progreso por etapas ─────────────────────────

function EtapasProgreso({ etapaActual, estado }: { etapaActual: EtapaProcesal; estado: EstadoExpediente }) {
  const actual = ETAPA_INDEX[etapaActual];
  const cerrado = estado === 'CONCLUIDO' || estado === 'ARCHIVADO';
  const observado = estado === 'OBSERVADO';

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900">Etapa procesal</h2>
        <p className="text-sm text-slate-600">
          {cerrado ? (
            'Proceso cerrado'
          ) : (
            <>
              En curso: <span className="font-semibold text-slate-900">{ETAPAS[actual].label}</span> ({actual + 1} de {ETAPAS.length})
            </>
          )}
        </p>
      </div>
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {ETAPAS.map((et, i) => {
          const completada = i < actual || (cerrado && i === actual);
          const enCurso = i === actual && !cerrado;
          return (
            <li key={et.id} aria-current={enCurso ? 'step' : undefined} className="min-w-0">
              <span
                className={cn(
                  'block h-3 rounded-full',
                  completada && 'bg-sello-600',
                  enCurso && (observado ? 'bg-amber-500 ring-4 ring-amber-200' : 'bg-emerald-500 ring-4 ring-emerald-200'),
                  !completada && !enCurso && 'border border-slate-300 bg-slate-200',
                )}
              />
              <span
                className={cn(
                  'mt-2.5 flex items-center gap-1 text-[11px] font-bold sm:text-xs',
                  enCurso ? (observado ? 'text-amber-700' : 'text-emerald-700') : completada ? 'text-sello-800' : 'text-slate-400',
                )}
              >
                {completada && <Check className="hidden size-3.5 shrink-0 sm:block" aria-hidden />}
                <span className="truncate">{et.label}</span>
              </span>
              <span className={cn('hidden truncate text-[11px] md:block', enCurso || completada ? 'text-slate-600' : 'text-slate-400')}>
                {et.descripcion}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

type Tono = 'azul' | 'indigo' | 'esmeralda' | 'ambar';

/** Tinte por tipo de indicador: el color ubica cada dato sin tener que leer la etiqueta. */
const TONOS: Record<Tono, { tarjeta: string; rotulo: string; valor: string; icono: string }> = {
  azul: { tarjeta: 'border-blue-200 bg-blue-50/80', rotulo: 'text-blue-800', valor: 'text-blue-950', icono: 'bg-blue-100 text-blue-700' },
  indigo: {
    tarjeta: 'border-indigo-200 bg-indigo-50/80',
    rotulo: 'text-indigo-800',
    valor: 'text-indigo-950',
    icono: 'bg-indigo-100 text-indigo-700',
  },
  esmeralda: {
    tarjeta: 'border-emerald-200 bg-emerald-50/80',
    rotulo: 'text-emerald-800',
    valor: 'text-emerald-950',
    icono: 'bg-emerald-100 text-emerald-700',
  },
  ambar: { tarjeta: 'border-amber-200 bg-amber-50/80', rotulo: 'text-amber-800', valor: 'text-amber-950', icono: 'bg-amber-100 text-amber-700' },
};
