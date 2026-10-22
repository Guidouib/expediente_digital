'use client';

import { motion } from 'framer-motion';
import { CalendarRange, FileDown, FileSpreadsheet, Gauge, Hourglass, Inbox, Loader2, RefreshCw, Scale } from 'lucide-react';
import { useMemo, useState } from 'react';
import { PageHero } from '@/components/ui/page-hero';
import { Skeleton } from '@/components/ui/skeleton';
import { useAsyncResource } from '@/hooks/use-async-resource';
import { obtenerReporte } from '@/lib/api';
import { ESPECIALIDAD_LABEL, ESTADO_META, ESTADOS } from '@/lib/constants';
import { descargarCsv, descargarPdf, type Agrupacion } from '@/lib/exportar-reporte';
import type { ConteoReporte, EstadoExpediente, Reporte } from '@/lib/types';
import { ui } from '@/lib/ui';
import { cn, formatFecha } from '@/lib/utils';

type Periodo = 'mes' | 'trimestre' | 'anio' | 'personalizado';

/** Colores sólidos por estado para gráficos (coherentes con los badges). */
export const COLOR_ESTADO: Record<EstadoExpediente, { hex: string; clase: string }> = {
  EN_TRAMITE: { hex: '#10b981', clase: 'bg-emerald-500' },
  OBSERVADO: { hex: '#f59e0b', clase: 'bg-amber-500' },
  CONCLUIDO: { hex: '#3b82f6', clase: 'bg-blue-500' },
  ARCHIVADO: { hex: '#f43f5e', clase: 'bg-rose-500' },
};

const iso = (d: Date) => d.toISOString().slice(0, 10);

function rango(periodo: Periodo, ahora: Date, personal: { desde: string; hasta: string }) {
  const hasta = iso(ahora);
  const restar = (meses: number) => {
    const d = new Date(ahora);
    d.setMonth(d.getMonth() - meses);
    d.setDate(d.getDate() + 1);
    return iso(d);
  };
  switch (periodo) {
    case 'mes':
      return { desde: restar(1), hasta };
    case 'trimestre':
      return { desde: restar(3), hasta };
    case 'anio':
      return { desde: `${ahora.getFullYear()}-01-01`, hasta: `${ahora.getFullYear()}-12-31` };
    case 'personalizado':
      return personal;
  }
}

export function Reportes() {
  const [ahora] = useState(() => new Date());
  const [periodo, setPeriodo] = useState<Periodo>('anio');
  const [personal, setPersonal] = useState({ desde: `${ahora.getFullYear() - 1}-01-01`, hasta: iso(ahora) });
  const [agrupacion, setAgrupacion] = useState<Agrupacion>('organo');
  const [exportando, setExportando] = useState<'pdf' | 'csv' | null>(null);

  const { desde, hasta } = rango(periodo, ahora, personal);
  const rangoValido = desde <= hasta;
  const reporte = useAsyncResource(`reporte:${desde}:${hasta}`, (signal) =>
    rangoValido ? obtenerReporte(desde, hasta, signal) : Promise.reject(new Error('La fecha inicial no puede ser posterior a la final.')),
  );
  const data = reporte.status === 'success' ? reporte.data : null;

  const periodos: { id: Periodo; label: string }[] = [
    { id: 'mes', label: 'Último mes' },
    { id: 'trimestre', label: 'Trimestre' },
    { id: 'anio', label: `Año ${ahora.getFullYear()}` },
    { id: 'personalizado', label: 'Personalizado' },
  ];

  const exportar = async (formato: 'pdf' | 'csv') => {
    if (!data) return;
    setExportando(formato);
    try {
      if (formato === 'pdf') await descargarPdf(data, agrupacion);
      else descargarCsv(data);
    } finally {
      setExportando(null);
    }
  };

  return (
    <div className="space-y-6 lg:space-y-8">
      <PageHero
        eyebrow="Panel analítico"
        titulo="Reportes"
        descripcion="Estadísticas de los expedientes ingresados en el periodo: estados, carga por juzgado y tiempos de resolución."
        acciones={
          <>
            <button
              type="button"
              disabled={!data || exportando !== null}
              onClick={() => exportar('pdf')}
              className={cn(ui.btn, 'bg-white text-red-700 shadow-md hover:bg-red-50')}
            >
              {exportando === 'pdf' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <FileDown className="size-4" aria-hidden />}
              Exportar en PDF
            </button>
            <button
              type="button"
              disabled={!data || exportando !== null}
              onClick={() => exportar('csv')}
              className={cn(ui.btn, 'bg-white text-emerald-700 shadow-md hover:bg-emerald-50')}
            >
              <FileSpreadsheet className="size-4" aria-hidden />
              Exportar en Excel
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3 rounded-xl bg-white p-3 text-slate-900 shadow-lg sm:flex-row sm:items-center">
          <span className="flex items-center gap-2 px-1 text-sm font-semibold text-slate-700">
            <CalendarRange className="size-4 text-sello-700" aria-hidden /> Periodo
          </span>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 sm:flex" role="radiogroup" aria-label="Periodo del reporte">
            {periodos.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={periodo === p.id}
                onClick={() => setPeriodo(p.id)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-semibold transition',
                  periodo === p.id ? 'bg-sello-700 text-white shadow-sm' : 'text-slate-600 hover:bg-white hover:text-slate-900',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          {periodo === 'personalizado' ? (
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <label className="flex items-center gap-1.5 text-sm text-slate-600">
                Desde
                <input type="date" value={personal.desde} max={personal.hasta} onChange={(e) => setPersonal((p) => ({ ...p, desde: e.target.value }))} className={cn(ui.input, 'h-9 w-auto')} />
              </label>
              <label className="flex items-center gap-1.5 text-sm text-slate-600">
                Hasta
                <input type="date" value={personal.hasta} min={personal.desde} onChange={(e) => setPersonal((p) => ({ ...p, hasta: e.target.value }))} className={cn(ui.input, 'h-9 w-auto')} />
              </label>
            </div>
          ) : (
            <p className="text-sm text-slate-500 sm:ml-auto">
              {formatFecha(desde, { dateStyle: 'medium', timeZone: 'UTC' })} – {formatFecha(hasta, { dateStyle: 'medium', timeZone: 'UTC' })}
            </p>
          )}
        </div>
      </PageHero>

      {reporte.status === 'error' && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center">
          <p className="font-semibold text-red-900">No se pudo generar el reporte</p>
          <p className="mt-1 text-sm text-red-800">{reporte.error}</p>
          {rangoValido && (
            <button type="button" onClick={reporte.reintentar} className={cn(ui.btn, ui.btnSecondary, 'mt-4')}>
              <RefreshCw className="size-4" aria-hidden /> Reintentar
            </button>
          )}
        </div>
      )}

      {/* KPIs */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label="Indicadores del periodo">
        <Kpi icon={Inbox} tono="azul" label="Expedientes ingresados" valor={data?.total} sub="Con fecha de inicio en el periodo" />
        <Kpi icon={Scale} tono="indigo" label="Concluidos en el periodo" valor={data?.resolucion.concluidos} sub="Con fecha de conclusión en el periodo" />
        <Kpi
          icon={Hourglass}
          tono="esmeralda"
          destacado
          label="Tiempo promedio de solución"
          valor={data ? data.resolucion.promedioDias : undefined}
          unidad="días"
          sub={
            data?.resolucion.promedioDias != null
              ? `Mín. ${data.resolucion.minimoDias} · máx. ${data.resolucion.maximoDias} días`
              : 'Sin expedientes concluidos en el periodo'
          }
        />
        <Kpi
          icon={Gauge}
          tono="ambar"
          label="Tasa de observación"
          valor={data ? (data.total ? Math.round((data.porEstado.OBSERVADO / data.total) * 100) : 0) : undefined}
          unidad="%"
          sub={data ? `${data.porEstado.OBSERVADO} de ${data.total} expedientes` : ''}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Distribución por estado */}
        <Tarjeta titulo="Distribución por estado" subtitulo="Expedientes ingresados en el periodo">
          {data ? <Dona reporte={data} /> : <Skeleton className="mx-auto size-48 rounded-full" />}
        </Tarjeta>

        {/* Carga de trabajo */}
        <Tarjeta
          titulo="Carga de trabajo"
          subtitulo={agrupacion === 'organo' ? 'Expedientes por juzgado, según estado' : 'Expedientes por especialidad, según estado'}
          accion={
            <div className="flex rounded-lg border border-slate-300 bg-white p-0.5" role="radiogroup" aria-label="Agrupar por">
              {(
                [
                  ['organo', 'Juzgado'],
                  ['especialidad', 'Especialidad'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={agrupacion === id}
                  onClick={() => setAgrupacion(id)}
                  className={cn('rounded-md px-2.5 py-1 text-xs font-semibold transition', agrupacion === id ? 'bg-sello-700 text-white' : 'text-slate-600 hover:bg-slate-100')}
                >
                  {label}
                </button>
              ))}
            </div>
          }
        >
          {data ? (
            <BarrasHorizontales
              filas={
                agrupacion === 'organo'
                  ? data.porOrgano
                  : data.porEspecialidad.map((f) => ({ ...f, nombre: ESPECIALIDAD_LABEL[f.nombre] }))
              }
            />
          ) : (
            <div className="space-y-4">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-7 w-full" />
              ))}
            </div>
          )}
        </Tarjeta>
      </div>

      <Tarjeta titulo="Ingresos por mes" subtitulo="Cantidad de expedientes iniciados en cada mes del periodo">
        {data ? <IngresosPorMes reporte={data} /> : <Skeleton className="h-48 w-full" />}
      </Tarjeta>
    </div>
  );
}

// ───────────────────────── Piezas ─────────────────────────

const TONO_KPI = {
  azul: { tarjeta: 'border-blue-200 bg-blue-50', icono: 'bg-blue-600', valor: 'text-blue-800', rotulo: 'text-blue-900' },
  indigo: { tarjeta: 'border-indigo-200 bg-indigo-50', icono: 'bg-indigo-600', valor: 'text-indigo-800', rotulo: 'text-indigo-900' },
  esmeralda: { tarjeta: 'border-emerald-300 bg-emerald-50', icono: 'bg-emerald-600', valor: 'text-emerald-800', rotulo: 'text-emerald-900' },
  ambar: { tarjeta: 'border-amber-200 bg-amber-50', icono: 'bg-amber-500', valor: 'text-amber-700', rotulo: 'text-amber-900' },
};

function Kpi({
  icon: Icon,
  tono,
  label,
  valor,
  unidad,
  sub,
  destacado,
}: {
  icon: typeof Inbox;
  tono: keyof typeof TONO_KPI;
  label: string;
  valor: number | null | undefined;
  unidad?: string;
  sub: string;
  destacado?: boolean;
}) {
  const t = TONO_KPI[tono];
  return (
    <div className={cn('rounded-xl border p-4 shadow-sm sm:p-5', t.tarjeta, destacado && 'ring-2 ring-emerald-500/30')}>
      <div className="flex items-start justify-between gap-2">
        <p className={cn('text-sm font-semibold', t.rotulo)}>{label}</p>
        <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg text-white shadow-sm', t.icono)}>
          <Icon className="size-[18px]" aria-hidden />
        </span>
      </div>
      {valor === undefined ? (
        <Skeleton className="mt-2 h-9 w-20" />
      ) : (
        <p className={cn('mt-1 text-3xl font-bold tabular-nums', t.valor)}>
          {valor ?? '—'}
          {valor != null && unidad && <span className="ml-1 text-base font-semibold">{unidad}</span>}
        </p>
      )}
      <p className="mt-1 text-xs text-slate-600">{sub}</p>
    </div>
  );
}

function Tarjeta({ titulo, subtitulo, accion, children }: { titulo: string; subtitulo: string; accion?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-4 sm:px-6">
        <div>
          <h2 className={ui.cardTitle}>{titulo}</h2>
          <p className={ui.cardSubtitle}>{subtitulo}</p>
        </div>
        {accion}
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function Dona({ reporte }: { reporte: Reporte }) {
  const R = 70;
  const C = 2 * Math.PI * R;
  const total = reporte.total;
  let acumulado = 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center">
      <div className="relative size-52 shrink-0">
        <svg viewBox="0 0 200 200" className="size-full -rotate-90" role="img" aria-label="Distribución de expedientes por estado">
          <circle cx="100" cy="100" r={R} fill="none" stroke="#e2e8f0" strokeWidth="26" />
          {total > 0 &&
            ESTADOS.map((e) => {
              const valor = reporte.porEstado[e];
              if (!valor) return null;
              const largo = (valor / total) * C;
              const offset = -acumulado;
              acumulado += largo;
              return (
                <motion.circle
                  key={e}
                  cx="100"
                  cy="100"
                  r={R}
                  fill="none"
                  stroke={COLOR_ESTADO[e].hex}
                  strokeWidth="26"
                  strokeDashoffset={offset}
                  initial={{ strokeDasharray: `0 ${C}` }}
                  animate={{ strokeDasharray: `${Math.max(largo - 2, 0)} ${C}` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-4xl font-bold tabular-nums text-slate-900">{total}</p>
            <p className="text-xs font-medium text-slate-500">expedientes</p>
          </div>
        </div>
      </div>

      <ul className="w-full max-w-xs space-y-2.5">
        {ESTADOS.map((e) => {
          const valor = reporte.porEstado[e];
          const pct = total ? Math.round((valor / total) * 100) : 0;
          return (
            <li key={e}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <span className={cn('size-3 rounded-sm', COLOR_ESTADO[e].clase)} aria-hidden /> {ESTADO_META[e].label}
                </span>
                <span className="tabular-nums text-slate-600">
                  <span className="font-bold text-slate-900">{valor}</span> · {pct}%
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <motion.div className={cn('h-full rounded-full', COLOR_ESTADO[e].clase)} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7 }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function BarrasHorizontales({ filas }: { filas: ConteoReporte[] }) {
  const max = Math.max(1, ...filas.map((f) => f.total));
  if (filas.length === 0) return <p className="py-10 text-center text-sm text-slate-500">Sin expedientes en el periodo.</p>;

  return (
    <div>
      <ul className="space-y-3.5">
        {filas.map((f) => (
          <li key={f.nombre}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate font-medium text-slate-800" title={f.nombre}>
                {f.nombre}
              </span>
              <span className="shrink-0 font-bold tabular-nums text-slate-900">{f.total}</span>
            </div>
            <div className="flex h-3.5 overflow-hidden rounded-full bg-slate-100" style={{ width: `${(f.total / max) * 100}%`, minWidth: '0.75rem' }}>
              {ESTADOS.map((e) =>
                f.porEstado[e] ? (
                  <motion.span
                    key={e}
                    className={cn('h-full', COLOR_ESTADO[e].clase)}
                    initial={{ width: 0 }}
                    animate={{ width: `${(f.porEstado[e] / f.total) * 100}%` }}
                    transition={{ duration: 0.6 }}
                    title={`${ESTADO_META[e].label}: ${f.porEstado[e]}`}
                  />
                ) : null,
              )}
            </div>
          </li>
        ))}
      </ul>
      <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
        {ESTADOS.map((e) => (
          <li key={e} className="flex items-center gap-1.5">
            <span className={cn('size-2.5 rounded-sm', COLOR_ESTADO[e].clase)} aria-hidden /> {ESTADO_META[e].label}
          </li>
        ))}
      </ul>
    </div>
  );
}

function IngresosPorMes({ reporte }: { reporte: Reporte }) {
  // Completa los meses sin ingresos para que el eje sea continuo.
  const meses = useMemo(() => {
    const conteo = new Map(reporte.ingresosPorMes.map((m) => [m.mes, m.total]));
    const out: { mes: string; total: number }[] = [];
    const d = new Date(`${reporte.desde.slice(0, 7)}-01T00:00:00Z`);
    const fin = reporte.hasta.slice(0, 7);
    while (d.toISOString().slice(0, 7) <= fin && out.length < 60) {
      const mes = d.toISOString().slice(0, 7);
      out.push({ mes, total: conteo.get(mes) ?? 0 });
      d.setUTCMonth(d.getUTCMonth() + 1);
    }
    return out;
  }, [reporte]);
  const max = Math.max(1, ...meses.map((m) => m.total));

  return (
    <div className="flex h-56 items-end gap-1.5 overflow-x-auto pb-1 sm:gap-3" role="img" aria-label="Ingresos de expedientes por mes">
      {meses.map((m) => (
        <div key={m.mes} className="flex h-full min-w-9 flex-1 flex-col items-center justify-end gap-1.5">
          <span className="text-xs font-bold tabular-nums text-slate-700">{m.total || ''}</span>
          <motion.div
            className={cn('w-full max-w-12 rounded-t-md', m.total ? 'bg-linear-to-t from-sello-700 to-sello-500' : 'bg-slate-100')}
            initial={{ height: 0 }}
            animate={{ height: `${Math.max((m.total / max) * 100, 3)}%` }}
            transition={{ duration: 0.6 }}
          />
          <span className="text-[11px] font-medium capitalize text-slate-500">
            {formatFecha(`${m.mes}-15`, { month: 'short', timeZone: 'UTC' }).replace('.', '')}
          </span>
        </div>
      ))}
    </div>
  );
}
