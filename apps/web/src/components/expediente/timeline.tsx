'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Download,
  Eye,
  FileText,
  Flag,
  Search,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { urlDocumento } from '@/lib/api';
import { ETAPAS, ETAPA_INDEX, TIPO_ACTUACION_META } from '@/lib/constants';
import type { Actuacion, Anexo, EtapaProcesal, TipoActuacion } from '@/lib/types';
import { ui } from '@/lib/ui';
import { cn, formatBytes, formatFecha, formatFechaHora, formatMesAnio, formatRelativo } from '@/lib/utils';

interface Props {
  actuaciones: Actuacion[];
  anexos: Anexo[];
  onVer: (anexo: Anexo, actuacion: Actuacion) => void;
  onResumir: (actuacion: Actuacion) => void;
}

type Orden = 'desc' | 'asc';

/** Filas de la cronología: separadores de mes intercalados con actuaciones. */
type Fila = { tipo: 'mes'; clave: string; titulo: string } | { tipo: 'actuacion'; actuacion: Actuacion };

export function Timeline({ actuaciones, anexos, onVer, onResumir }: Props) {
  const [tipo, setTipo] = useState<TipoActuacion | ''>('');
  const [etapa, setEtapa] = useState<EtapaProcesal | ''>('');
  const [soloHitos, setSoloHitos] = useState(false);
  const [orden, setOrden] = useState<Orden>('desc');
  const [texto, setTexto] = useState('');
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set());

  const ahora = useMemo(() => Date.now(), []);

  const documentoDe = useMemo(() => {
    const mapa = new Map<string, Anexo>();
    for (const a of anexos) if (a.actuacionId && !mapa.has(a.actuacionId)) mapa.set(a.actuacionId, a);
    return mapa;
  }, [anexos]);

  const tiposPresentes = useMemo(
    () => (Object.keys(TIPO_ACTUACION_META) as TipoActuacion[]).filter((t) => actuaciones.some((a) => a.tipo === t)),
    [actuaciones],
  );
  const etapasPresentes = useMemo(() => ETAPAS.filter((e) => actuaciones.some((a) => a.etapa === e.id)), [actuaciones]);

  const visibles = useMemo(() => {
    const t = texto.trim().toLowerCase();
    return actuaciones
      .filter(
        (a) =>
          (!tipo || a.tipo === tipo) &&
          (!etapa || a.etapa === etapa) &&
          (!soloHitos || a.esHito) &&
          (!t || `${a.titulo} ${a.descripcion}`.toLowerCase().includes(t)),
      )
      .sort((a, b) => (orden === 'desc' ? b.fecha.localeCompare(a.fecha) : a.fecha.localeCompare(b.fecha)));
  }, [actuaciones, tipo, etapa, soloHitos, texto, orden]);

  const filas = useMemo(() => {
    const out: Fila[] = [];
    let mes = '';
    for (const a of visibles) {
      const clave = a.fecha.slice(0, 7);
      if (clave !== mes) {
        mes = clave;
        out.push({ tipo: 'mes', clave, titulo: formatMesAnio(a.fecha) });
      }
      out.push({ tipo: 'actuacion', actuacion: a });
    }
    return out;
  }, [visibles]);

  const hayFiltros = tipo !== '' || etapa !== '' || soloHitos || texto.trim() !== '';
  const todosAbiertos = visibles.length > 0 && visibles.every((a) => abiertos.has(a.id));
  const hitos = actuaciones.filter((a) => a.esHito).length;

  const alternar = (id: string) =>
    setAbiertos((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const limpiar = () => {
    setTipo('');
    setEtapa('');
    setSoloHitos(false);
    setTexto('');
  };

  return (
    <div>
      {/* Barra de herramientas */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-300 bg-slate-200/50 p-3 2xl:flex-row 2xl:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscar en las actuaciones"
            aria-label="Buscar en las actuaciones"
            className={cn(ui.input, 'pl-9')}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoActuacion | '')}
            aria-label="Tipo de actuación"
            className={cn(ui.select, 'sm:w-44')}
          >
            <option value="">Todos los tipos</option>
            {tiposPresentes.map((t) => (
              <option key={t} value={t}>
                {TIPO_ACTUACION_META[t].label}
              </option>
            ))}
          </select>
          <select
            value={etapa}
            onChange={(e) => setEtapa(e.target.value as EtapaProcesal | '')}
            aria-label="Etapa procesal"
            className={cn(ui.select, 'sm:w-44')}
          >
            <option value="">Todas las etapas</option>
            {etapasPresentes.map((e) => (
              <option key={e.id} value={e.id}>
                {e.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            aria-pressed={soloHitos}
            onClick={() => setSoloHitos((v) => !v)}
            className={cn(ui.btn, ui.btnSecondary, 'px-3', soloHitos && 'border-sello-600 bg-sello-50 text-sello-800 hover:bg-sello-50')}
          >
            <Flag className={cn('size-4', soloHitos && 'fill-current')} aria-hidden />
            Hitos <span className="tabular-nums text-slate-400">{hitos}</span>
          </button>
          <button
            type="button"
            onClick={() => setOrden((o) => (o === 'desc' ? 'asc' : 'desc'))}
            className={cn(ui.btn, ui.btnSecondary, 'px-3')}
            aria-label={orden === 'desc' ? 'Orden: más recientes primero' : 'Orden: más antiguas primero'}
          >
            {orden === 'desc' ? <ArrowDownWideNarrow className="size-4" aria-hidden /> : <ArrowUpWideNarrow className="size-4" aria-hidden />}
            {orden === 'desc' ? 'Recientes' : 'Antiguas'}
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-b border-slate-200 pb-3 text-sm">
        <p className="text-slate-500" aria-live="polite">
          {hayFiltros ? (
            <>
              <span className="font-semibold text-slate-900">{visibles.length}</span> de {actuaciones.length} actuaciones
              <button type="button" onClick={limpiar} className="ml-3 font-semibold text-sello-700 hover:underline">
                Quitar filtros
              </button>
            </>
          ) : (
            <>
              <span className="font-semibold text-slate-900">{actuaciones.length}</span> actuaciones · toque una para ver el detalle
            </>
          )}
        </p>
        {visibles.length > 0 && (
          <button
            type="button"
            onClick={() => setAbiertos(todosAbiertos ? new Set() : new Set(visibles.map((a) => a.id)))}
            className={cn(ui.btn, ui.btnGhost, ui.btnSm, 'hidden px-2 sm:inline-flex')}
          >
            {todosAbiertos ? <ChevronsDownUp className="size-4" aria-hidden /> : <ChevronsUpDown className="size-4" aria-hidden />}
            {todosAbiertos ? 'Contraer todo' : 'Expandir todo'}
          </button>
        )}
      </div>

      {/* Cronología */}
      {visibles.length === 0 ? (
        <div className="py-14 text-center">
          <p className="font-semibold text-slate-900">Ninguna actuación coincide con los filtros</p>
          <button type="button" onClick={limpiar} className={cn(ui.btn, ui.btnSecondary, 'mt-4')}>
            Quitar filtros
          </button>
        </div>
      ) : (
        <ol className="pt-5" aria-label="Cronología procesal">
          {filas.map((f, i) => {
            const primera = i === 0;
            const ultima = i === filas.length - 1;
            if (f.tipo === 'mes') {
              return (
                <li key={f.clave} className={cn(Columnas, 'pb-4')}>
                  <span className="hidden sm:block" />
                  <Riel primera={primera} ultima={ultima}>
                    <span className="relative z-10 mt-1 size-3.5 rounded-full bg-slate-900 ring-4 ring-white" />
                  </Riel>
                  <h3 className="justify-self-start rounded-md bg-slate-900 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-sm">{f.titulo}</h3>
                </li>
              );
            }
            const a = f.actuacion;
            return (
              <ItemActuacion
                  key={a.id}
                  actuacion={a}
                  documento={documentoDe.get(a.id)}
                  abierto={abiertos.has(a.id)}
                  futura={new Date(a.fecha).getTime() > ahora}
                  ultima={ultima}
                  onAlternar={() => alternar(a.id)}
                  onVer={onVer}
                  onResumir={onResumir}
                />
            );
          })}
        </ol>
      )}
    </div>
  );
}

// Fecha (solo ≥ sm) · nodo sobre el riel · tarjeta
const Columnas = 'grid grid-cols-[40px_minmax(0,1fr)] gap-x-3 sm:grid-cols-[84px_40px_minmax(0,1fr)] sm:gap-x-4';

/** Columna del riel: el conector vertical atraviesa la fila completa, incluido el espacio inferior. */
function Riel({ primera, ultima, children }: { primera?: boolean; ultima?: boolean; children: React.ReactNode }) {
  return (
    <div className="relative flex justify-center">
      <span
        aria-hidden
        className={cn('absolute left-1/2 -translate-x-1/2 border-l-2 border-slate-300', primera ? 'top-3' : 'top-0', ultima ? 'h-5' : 'bottom-0')}
      />
      {children}
    </div>
  );
}

function ItemActuacion({
  actuacion: a,
  documento,
  abierto,
  futura,
  ultima,
  onAlternar,
  onVer,
  onResumir,
}: {
  actuacion: Actuacion;
  documento: Anexo | undefined;
  abierto: boolean;
  futura: boolean;
  ultima: boolean;
  onAlternar: () => void;
  onVer: (anexo: Anexo, actuacion: Actuacion) => void;
  onResumir: (actuacion: Actuacion) => void;
}) {
  const meta = TIPO_ACTUACION_META[a.tipo];
  const Icon = meta.icon;
  const panelId = `act-${a.id}`;
  const alerta = a.tipo === 'OBSERVACION';

  return (
    <motion.li layout="position" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cn(Columnas, !ultima && 'pb-5')}>
      {/* Fecha: también despliega el detalle */}
      <button
        type="button"
        onClick={onAlternar}
        tabIndex={-1}
        aria-hidden
        className="hidden self-start pt-1 text-right sm:block"
      >
        <span className={cn('block text-2xl font-bold leading-none tabular-nums', futura ? 'text-amber-700' : 'text-slate-900')}>
          {formatFecha(a.fecha, { day: '2-digit' })}
        </span>
        <span className="mt-1 block text-xs font-semibold uppercase text-slate-500">
          {formatFecha(a.fecha, { month: 'short', year: 'numeric' }).replace('.', '')}
        </span>
        <span className="block font-mono text-[11px] text-slate-400">{formatFecha(a.fecha, { hour: '2-digit', minute: '2-digit' })}</span>
      </button>

      {/* Hito sobre el riel */}
      <Riel ultima={ultima}>
        <span
          className={cn(
            'relative z-10 grid size-10 place-items-center rounded-full shadow-md ring-4 ring-white',
            futura
              ? 'border-2 border-dashed border-amber-500 bg-amber-50 text-amber-600 shadow-none'
              : cn('text-white', alerta ? 'bg-amber-500' : a.esHito ? 'bg-indigo-600 ring-indigo-100' : meta.nodo),
          )}
          title={a.esHito ? 'Hito procesal' : meta.label}
        >
          <Icon className="size-[18px]" aria-hidden />
        </span>
      </Riel>

      {/* Tarjeta */}
      <article
        className={cn(
          'min-w-0 overflow-hidden rounded-lg border bg-white shadow-sm transition',
          futura
            ? 'border-dashed border-amber-300 bg-amber-50/60'
            : alerta
              ? 'border-amber-200 bg-amber-50/60'
              : abierto
                ? 'border-sello-300 shadow-md ring-1 ring-sello-200'
                : 'border-slate-200 hover:border-slate-300 hover:shadow-md',
        )}
      >
        <button
          type="button"
          onClick={onAlternar}
          aria-expanded={abierto}
          aria-controls={panelId}
          className="flex w-full items-start gap-3 p-4 text-left"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
              <span className={cn('inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-semibold', meta.badge)}>
                <Icon className="size-3" aria-hidden />
                {meta.label}
              </span>
              {a.esHito && !futura && (
                <span className="inline-flex items-center gap-1 rounded-md border border-indigo-300 bg-indigo-100 px-2 py-0.5 font-semibold text-indigo-900">
                  <Flag className="size-3 fill-current" aria-hidden /> Hito procesal
                </span>
              )}
              {futura && (
                <span className="inline-flex items-center rounded-md border border-amber-300 bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                  Programada · {formatRelativo(a.fecha)}
                </span>
              )}
              <span className="font-mono text-slate-400">N.° {String(a.numero).padStart(3, '0')}</span>
              <time dateTime={a.fecha} className="text-slate-500 sm:hidden">
                · {formatFechaHora(a.fecha)}
              </time>
            </div>
            <h4 className="mt-2 text-[15px] font-semibold leading-snug text-slate-900">{a.titulo}</h4>
            {!abierto && <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-600">{a.descripcion}</p>}
          </div>
          <span
            className={cn(
              'grid size-7 shrink-0 place-items-center rounded-md transition',
              abierto ? 'bg-sello-50 text-sello-700' : 'text-slate-400',
            )}
          >
            <ChevronDown className={cn('size-4 transition-transform', abierto && 'rotate-180')} aria-hidden />
          </span>
        </button>

        <AnimatePresence initial={false}>
          {abierto && (
            <motion.div
              id={panelId}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 40 }}
              className="overflow-hidden"
            >
              <div className="border-t border-sello-100 bg-sello-50/50 px-4 py-4">
                <p className="text-sm leading-relaxed text-slate-700">{a.descripcion}</p>
                <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
                  <Dato label="Fecha y hora" valor={formatFechaHora(a.fecha)} />
                  <Dato label="Etapa" valor={ETAPAS[ETAPA_INDEX[a.etapa]].label} />
                  <Dato label="Folios" valor={a.folios != null ? String(a.folios) : '—'} mono />
                  <Dato label="Registrado por" valor={a.usuarioRegistro ?? '—'} mono />
                </dl>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AccionesActuacion actuacion={a} documento={documento} onVer={onVer} onResumir={onResumir} />
      </article>
    </motion.li>
  );
}

function Dato({ label, valor, mono }: { label: string; valor: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={cn('break-words text-sm font-medium text-slate-900', mono && 'font-mono text-[13px]')}>{valor}</dd>
    </div>
  );
}

const SIN_DOCUMENTO = 'Disponible cuando se realice la actuación';

/** Ver · Descargar · Resumir, igual que en el registro de actuaciones de referencia. */
function AccionesActuacion({
  actuacion,
  documento,
  onVer,
  onResumir,
}: {
  actuacion: Actuacion;
  documento: Anexo | undefined;
  onVer: (anexo: Anexo, actuacion: Actuacion) => void;
  onResumir: (actuacion: Actuacion) => void;
}) {
  const base = cn(ui.btn, ui.btnSm, 'px-2 sm:px-3 [&>svg]:hidden sm:[&>svg]:block');
  const neutro = 'border border-slate-300 bg-white text-slate-700 shadow-xs hover:bg-slate-100';

  return (
    <div className="grid grid-cols-3 items-center gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2.5 sm:flex">
      <button
        type="button"
        disabled={!documento}
        title={documento ? undefined : SIN_DOCUMENTO}
        onClick={() => documento && onVer(documento, actuacion)}
        className={cn(base, neutro)}
      >
        <Eye className="size-3.5" aria-hidden /> Ver
      </button>

      {documento ? (
        <a href={urlDocumento(documento.id, { descarga: true })} download={documento.nombre} className={cn(base, neutro)}>
          <Download className="size-3.5" aria-hidden /> Descargar
        </a>
      ) : (
        <button type="button" disabled title={SIN_DOCUMENTO} className={cn(base, neutro)}>
          <Download className="size-3.5" aria-hidden /> Descargar
        </button>
      )}

      <button
        type="button"
        onClick={() => onResumir(actuacion)}
        className={cn(base, 'border border-violet-300 bg-violet-100 text-violet-800 hover:bg-violet-200 [&>svg]:text-violet-600')}
      >
        <Sparkles className="size-3.5" aria-hidden /> Resumir
      </button>

      <span className="ml-auto hidden min-w-0 items-center gap-1.5 text-xs text-slate-500 md:flex">
        {documento ? (
          <>
            <FileText className="size-3.5 shrink-0 text-red-600" aria-hidden />
            <span className="truncate font-mono">{documento.nombre}</span>
            <span className="shrink-0 tabular-nums text-slate-400">{formatBytes(documento.tamanoBytes)}</span>
          </>
        ) : (
          <span className="text-slate-400">{SIN_DOCUMENTO}</span>
        )}
      </span>
    </div>
  );
}
