'use client';

import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Briefcase,
  CalendarClock,
  Check,
  Eye,
  FolderPlus,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useMemo, useState } from 'react';
import { EstadoBadge } from '@/components/ui/estado-badge';
import { PageHero } from '@/components/ui/page-hero';
import { Skeleton } from '@/components/ui/skeleton';
import { useAsyncResource } from '@/hooks/use-async-resource';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import {
  actualizarMiExpediente,
  agregarMiExpediente,
  quitarMiExpediente,
  useMisExpedientes,
  type MiExpediente,
  type MiRol,
  type Prioridad,
} from '@/hooks/use-mis-expedientes';
import { buscarExpedientes, obtenerExpediente } from '@/lib/api';
import { normalizarCodigo, pareceCodigo } from '@/lib/codigo';
import type { ExpedienteDetalle, ExpedienteResumen } from '@/lib/types';
import { ui } from '@/lib/ui';
import { cn, formatFecha, formatFechaHora, formatRelativo } from '@/lib/utils';

type Pestana = 'todos' | 'activa' | 'pasiva' | 'favoritos';

const PRIORIDAD: Record<Prioridad, { label: string; clase: string; punto: string }> = {
  alta: { label: 'Alta', clase: 'border-red-300 bg-red-50 text-red-800', punto: 'bg-red-500' },
  media: { label: 'Media', clase: 'border-amber-300 bg-amber-50 text-amber-800', punto: 'bg-amber-500' },
  baja: { label: 'Baja', clase: 'border-emerald-300 bg-emerald-50 text-emerald-800', punto: 'bg-emerald-500' },
};

const ROL: Record<MiRol, string> = { activa: 'Demandante', pasiva: 'Demandado' };

interface Fila {
  mio: MiExpediente;
  detalle: ExpedienteDetalle | null;
  proxima: { fecha: string; titulo: string } | null;
}

export function MisExpedientes() {
  const mios = useMisExpedientes();
  const [pestana, setPestana] = useState<Pestana>('todos');
  const [agregando, setAgregando] = useState(false);

  // Los detalles se piden de nuevo solo cuando cambia la lista de códigos (no al editar notas).
  const codigos = useMemo(() => mios.map((m) => m.codigo).sort().join('|'), [mios]);
  const detalles = useAsyncResource(`mis:${codigos}`, async () => {
    const lista = codigos ? codigos.split('|') : [];
    const res = await Promise.all(lista.map((c) => obtenerExpediente(c).catch(() => null)));
    return new Map(lista.map((c, i) => [c, res[i]]));
  });

  const [ahora] = useState(() => Date.now());
  const filas: Fila[] = useMemo(() => {
    const mapa = detalles.status === 'success' ? detalles.data : new Map<string, ExpedienteDetalle | null>();
    return mios.map((mio) => {
      const detalle = mapa.get(mio.codigo) ?? null;
      const proxima =
        detalle?.actuaciones
          .filter((a) => new Date(a.fecha).getTime() > ahora)
          .sort((a, b) => a.fecha.localeCompare(b.fecha))
          .map((a) => ({ fecha: a.fecha, titulo: a.titulo }))[0] ?? null;
      return { mio, detalle, proxima };
    });
  }, [mios, detalles, ahora]);

  const mesActual = new Date(ahora).toISOString().slice(0, 7);
  const audienciasMes = filas.flatMap((f) =>
    (f.detalle?.actuaciones ?? [])
      .filter((a) => a.tipo === 'AUDIENCIA' && a.fecha.slice(0, 7) === mesActual && new Date(a.fecha).getTime() > ahora)
      .map((a) => ({ codigo: f.mio.codigo, fecha: a.fecha })),
  );
  const observados = filas.filter((f) => f.detalle?.estado === 'OBSERVADO');

  const visibles = filas.filter((f) =>
    pestana === 'todos' ? true : pestana === 'favoritos' ? f.mio.favorito : f.mio.rol === pestana,
  );

  const pestanas: { id: Pestana; label: string; cuenta: number; icon?: typeof Star }[] = [
    { id: 'todos', label: 'Todos mis casos', cuenta: mios.length },
    { id: 'activa', label: 'Como demandante', cuenta: mios.filter((m) => m.rol === 'activa').length },
    { id: 'pasiva', label: 'Como demandado', cuenta: mios.filter((m) => m.rol === 'pasiva').length },
    { id: 'favoritos', label: 'Mis favoritos', cuenta: mios.filter((m) => m.favorito).length, icon: Star },
  ];

  const cargando = detalles.status === 'loading';

  return (
    <div className="space-y-6 lg:space-y-8">
      <PageHero
        eyebrow="Mi cartera"
        titulo="Mis expedientes"
        descripcion="Los casos que patrocina: prioridad, notas y próximas diligencias en un solo lugar. Se guardan en este navegador."
        acciones={
          <button
            type="button"
            onClick={() => setAgregando((v) => !v)}
            aria-expanded={agregando}
            className={cn(ui.btn, 'bg-white text-sello-900 shadow-md hover:bg-sello-50')}
          >
            {agregando ? <X className="size-4" aria-hidden /> : <FolderPlus className="size-4" aria-hidden />}
            {agregando ? 'Cerrar' : 'Agregar expediente'}
          </button>
        }
      >
        <AnimatePresence initial={false}>
          {agregando && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <AgregarExpediente yaAgregados={mios.map((m) => m.codigo)} />
            </motion.div>
          )}
        </AnimatePresence>
      </PageHero>

      {/* Métricas personales */}
      <section className="grid gap-3 sm:grid-cols-3 sm:gap-4" aria-label="Resumen de mi cartera">
        <Metrica
          icon={CalendarClock}
          tono="ambar"
          label="Próximas audiencias este mes"
          valor={cargando ? null : audienciasMes.length}
          detalle={
            audienciasMes[0]
              ? `Siguiente: ${formatFecha(audienciasMes[0].fecha, { day: 'numeric', month: 'short' })} · ${formatRelativo(audienciasMes[0].fecha)}`
              : 'Sin audiencias pendientes este mes'
          }
        />
        <Metrica
          icon={AlertTriangle}
          tono="rojo"
          label="Casos con observaciones pendientes"
          valor={cargando ? null : observados.length}
          detalle={observados.length ? observados.map((o) => o.detalle!.materia).join(' · ') : 'Ninguno por subsanar'}
        />
        <Metrica icon={Briefcase} tono="esmeralda" label="Total de casos a mi cargo" valor={mios.length} detalle={`${mios.filter((m) => m.prioridad === 'alta').length} con prioridad alta`} />
      </section>

      {/* Tabla */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-md" aria-label="Mis expedientes">
        <div className="overflow-x-auto border-b border-slate-200 bg-slate-50 px-2 sm:px-4" role="tablist" aria-label="Filtrar mis casos">
          <div className="flex min-w-max">
            {pestanas.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={pestana === t.id}
                onClick={() => setPestana(t.id)}
                className={cn(
                  'relative flex items-center gap-2 px-3 py-4 text-sm font-semibold transition sm:px-4',
                  pestana === t.id ? 'text-sello-800' : 'text-slate-500 hover:text-slate-900',
                )}
              >
                {t.icon && <t.icon className={cn('size-4', pestana === t.id ? 'fill-amber-400 text-amber-500' : 'text-amber-500')} aria-hidden />}
                {t.label}
                <span className={cn('rounded-full px-2 py-0.5 text-xs tabular-nums', pestana === t.id ? 'bg-sello-100 text-sello-800' : 'bg-slate-200 text-slate-600')}>
                  {t.cuenta}
                </span>
                {pestana === t.id && <motion.span layoutId="mis-tab" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-sello-700" />}
              </button>
            ))}
          </div>
        </div>

        {visibles.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-full bg-slate-100">
              {pestana === 'favoritos' ? <Star className="size-6 text-amber-500" aria-hidden /> : <Briefcase className="size-6 text-slate-500" aria-hidden />}
            </span>
            <p className="mt-4 font-semibold text-slate-900">
              {pestana === 'favoritos' ? 'Aún no marcó expedientes como favoritos' : 'No hay expedientes en esta vista'}
            </p>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              {pestana === 'favoritos'
                ? 'Use la estrella de cada fila para tener a mano los casos que revisa con más frecuencia.'
                : 'Agregue un expediente por su número o búsquelo por materia o nombre de una parte.'}
            </p>
            {pestana !== 'favoritos' && (
              <button type="button" onClick={() => setAgregando(true)} className={cn(ui.btn, ui.btnPrimary, 'mt-5')}>
                <Plus className="size-4" aria-hidden /> Agregar expediente
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="border-b border-slate-300 bg-slate-200/70 text-xs font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th scope="col" className="py-3 pl-6 pr-3">
                    Expediente
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Prioridad
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Estado
                  </th>
                  <th scope="col" className="px-3 py-3">
                    Próxima diligencia
                  </th>
                  <th scope="col" className="w-[28%] px-3 py-3">
                    Notas / recordatorios
                  </th>
                  <th scope="col" className="py-3 pl-3 pr-6 text-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibles.map((f) => (
                  <FilaMia key={f.mio.codigo} fila={f} cargando={cargando} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

// ───────────────────────── Métrica ─────────────────────────

const TONO = {
  ambar: { tarjeta: 'border-amber-200 bg-amber-50', icono: 'bg-amber-500', valor: 'text-amber-700', rotulo: 'text-amber-900' },
  rojo: { tarjeta: 'border-red-200 bg-red-50', icono: 'bg-red-500', valor: 'text-red-700', rotulo: 'text-red-900' },
  esmeralda: { tarjeta: 'border-emerald-200 bg-emerald-50', icono: 'bg-emerald-600', valor: 'text-emerald-700', rotulo: 'text-emerald-900' },
};

function Metrica({
  icon: Icon,
  tono,
  label,
  valor,
  detalle,
}: {
  icon: typeof Star;
  tono: keyof typeof TONO;
  label: string;
  valor: number | null;
  detalle: string;
}) {
  const t = TONO[tono];
  return (
    <div className={cn('flex items-start gap-4 rounded-xl border p-5 shadow-sm', t.tarjeta)}>
      <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl text-white shadow-sm', t.icono)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className={cn('text-sm font-semibold', t.rotulo)}>{label}</p>
        {valor === null ? <Skeleton className="mt-1.5 h-8 w-12" /> : <p className={cn('text-3xl font-bold tabular-nums', t.valor)}>{valor}</p>}
        <p className="truncate text-xs text-slate-600" title={detalle}>
          {detalle}
        </p>
      </div>
    </div>
  );
}

// ───────────────────────── Fila ─────────────────────────

function FilaMia({ fila: { mio, detalle, proxima }, cargando }: { fila: Fila; cargando: boolean }) {
  const [confirmar, setConfirmar] = useState(false);
  const p = PRIORIDAD[mio.prioridad];

  return (
    <tr className="border-b border-slate-200 align-top transition last:border-b-0 even:bg-slate-50 hover:bg-sello-50/50">
      <td className="py-4 pl-6 pr-3">
        <div className="flex items-start gap-2">
          <button
            type="button"
            onClick={() => actualizarMiExpediente(mio.codigo, { favorito: !mio.favorito })}
            aria-pressed={mio.favorito}
            aria-label={mio.favorito ? 'Quitar de favoritos' : 'Marcar como favorito'}
            className="mt-0.5 rounded p-0.5 transition hover:bg-amber-100"
          >
            <Star className={cn('size-4', mio.favorito ? 'fill-amber-400 text-amber-500' : 'text-slate-300')} />
          </button>
          <div className="min-w-0">
            <Link href={`/expedientes/${mio.codigo}`} className="whitespace-nowrap font-mono text-[13px] font-bold text-sello-700 hover:underline">
              {mio.codigo}
            </Link>
            {cargando ? (
              <Skeleton className="mt-1.5 h-4 w-40" />
            ) : detalle ? (
              <>
                <p className="mt-0.5 font-semibold text-slate-900">{detalle.materia}</p>
                <p className="text-xs text-slate-500">{detalle.organoJurisdiccional}</p>
              </>
            ) : (
              <p className="mt-0.5 text-xs text-red-700">No se encontró el expediente</p>
            )}
            <label className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500">
              Represento al
              <select
                value={mio.rol}
                onChange={(e) => actualizarMiExpediente(mio.codigo, { rol: e.target.value as MiRol })}
                className="rounded-md border border-slate-300 bg-white px-1.5 py-0.5 text-xs font-semibold text-slate-800"
              >
                <option value="activa">{ROL.activa.toLowerCase()}</option>
                <option value="pasiva">{ROL.pasiva.toLowerCase()}</option>
              </select>
            </label>
          </div>
        </div>
      </td>
      <td className="px-3 py-4">
        <label className="sr-only" htmlFor={`prio-${mio.codigo}`}>
          Prioridad
        </label>
        <div className={cn('relative inline-flex items-center rounded-full border pl-2.5', p.clase)}>
          <span className={cn('size-2 rounded-full', p.punto)} aria-hidden />
          <select
            id={`prio-${mio.codigo}`}
            value={mio.prioridad}
            onChange={(e) => actualizarMiExpediente(mio.codigo, { prioridad: e.target.value as Prioridad })}
            className="cursor-pointer appearance-none bg-transparent py-1 pl-1.5 pr-3 text-xs font-bold outline-none"
          >
            {(Object.keys(PRIORIDAD) as Prioridad[]).map((k) => (
              <option key={k} value={k}>
                {PRIORIDAD[k].label}
              </option>
            ))}
          </select>
        </div>
      </td>
      <td className="px-3 py-4">{detalle ? <EstadoBadge estado={detalle.estado} /> : cargando ? <Skeleton className="h-6 w-24 rounded-full" /> : '—'}</td>
      <td className="px-3 py-4">
        {proxima ? (
          <>
            <p className="font-semibold text-amber-800" title={formatFechaHora(proxima.fecha)}>
              {formatFecha(proxima.fecha, { day: 'numeric', month: 'short' })} · {formatRelativo(proxima.fecha)}
            </p>
            <p className="max-w-48 truncate text-xs text-slate-500" title={proxima.titulo}>
              {proxima.titulo}
            </p>
          </>
        ) : (
          <span className="text-slate-400">{cargando ? '…' : 'Sin programar'}</span>
        )}
      </td>
      <td className="px-3 py-4">
        <NotaEditable codigo={mio.codigo} nota={mio.nota} />
      </td>
      <td className="py-4 pl-3 pr-6">
        <div className="flex items-center justify-end gap-1.5">
          {confirmar ? (
            <>
              <button type="button" onClick={() => quitarMiExpediente(mio.codigo)} className={cn(ui.btn, ui.btnSm, 'bg-red-600 px-2.5 text-white hover:bg-red-700')}>
                Quitar
              </button>
              <button type="button" onClick={() => setConfirmar(false)} className={cn(ui.btn, ui.btnSm, ui.btnSecondary, 'px-2.5')}>
                Cancelar
              </button>
            </>
          ) : (
            <>
              <Link href={`/expedientes/${mio.codigo}`} className={cn(ui.btn, ui.btnSm, 'bg-sello-700 px-3 text-white shadow-sm hover:bg-sello-800')}>
                <Eye className="size-3.5" aria-hidden /> Ver
              </Link>
              <button
                type="button"
                onClick={() => setConfirmar(true)}
                className="grid size-8 place-items-center rounded-lg border border-slate-300 bg-white text-slate-500 transition hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                aria-label={`Quitar ${mio.codigo} de mis expedientes`}
                title="Quitar de mis expedientes"
              >
                <Trash2 className="size-4" />
              </button>
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

/** Nota personal: se guarda al salir del campo o con Ctrl+Enter. */
function NotaEditable({ codigo, nota }: { codigo: string; nota: string }) {
  const [texto, setTexto] = useState(nota);
  const [guardado, setGuardado] = useState(false);

  useEffect(() => setTexto(nota), [nota]);

  const guardar = () => {
    if (texto.trim() === nota) return;
    actualizarMiExpediente(codigo, { nota: texto.trim() });
    setGuardado(true);
    setTimeout(() => setGuardado(false), 1500);
  };

  return (
    <div className="relative">
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={guardar}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) (e.target as HTMLTextAreaElement).blur();
          if (e.key === 'Escape') setTexto(nota);
        }}
        rows={2}
        maxLength={280}
        placeholder="Agregar un recordatorio…"
        aria-label={`Nota para ${codigo}`}
        className="w-full resize-none rounded-lg border border-amber-200 bg-amber-50/50 px-2.5 py-1.5 text-xs leading-relaxed text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-amber-400 focus:bg-white focus:ring-4 focus:ring-amber-400/15"
      />
      {guardado && (
        <span className="absolute -top-2 right-2 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
          <Check className="size-3" aria-hidden /> Guardado
        </span>
      )}
    </div>
  );
}

// ───────────────────────── Agregar ─────────────────────────

function AgregarExpediente({ yaAgregados }: { yaAgregados: string[] }) {
  const ids = useId();
  const [termino, setTermino] = useState('');
  const [rol, setRol] = useState<MiRol>('activa');
  const [resultados, setResultados] = useState<ExpedienteResumen[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const diferido = useDebouncedValue(termino.trim(), 300);

  useEffect(() => {
    if (diferido.length < 2) return;
    const ctrl = new AbortController();
    setCargando(true);
    buscarExpedientes(pareceCodigo(diferido) ? { codigo: normalizarCodigo(diferido) } : { q: diferido }, ctrl.signal)
      .then((r) => setResultados(r.items))
      .catch(() => !ctrl.signal.aborted && setResultados([]))
      .finally(() => !ctrl.signal.aborted && setCargando(false));
    return () => ctrl.abort();
  }, [diferido]);

  return (
    <div className="rounded-xl bg-white p-4 text-slate-900 shadow-lg sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor={`${ids}-q`} className="sr-only">
            Número de expediente, materia o parte
          </label>
          {cargando ? (
            <Loader2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-sello-600" aria-hidden />
          ) : (
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          )}
          <input
            id={`${ids}-q`}
            value={termino}
            onChange={(e) => setTermino(e.target.value)}
            placeholder="Número de expediente, materia o nombre de una parte"
            autoFocus
            autoComplete="off"
            className={cn(ui.input, 'h-11 pl-9')}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          Represento al
          <select value={rol} onChange={(e) => setRol(e.target.value as MiRol)} className={cn(ui.select, 'h-11 w-40')}>
            <option value="activa">Demandante</option>
            <option value="pasiva">Demandado</option>
          </select>
        </label>
      </div>

      {diferido.length >= 2 && resultados && (
        <ul className="mt-3 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
          {resultados.length === 0 && <li className="px-4 py-6 text-center text-sm text-slate-500">Ningún expediente coincide con “{diferido}”.</li>}
          {resultados.map((r) => {
            const ya = yaAgregados.includes(r.codigo);
            return (
              <li key={r.id} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-xs font-bold text-sello-700">{r.codigo}</p>
                  <p className="truncate text-sm font-medium text-slate-900">{r.materia}</p>
                </div>
                <EstadoBadge estado={r.estado} size="sm" />
                <button
                  type="button"
                  disabled={ya}
                  onClick={() => agregarMiExpediente(r.codigo, rol)}
                  className={cn(ui.btn, ui.btnSm, ya ? 'bg-slate-100 text-slate-500' : 'bg-sello-700 px-3 text-white hover:bg-sello-800')}
                >
                  {ya ? <Check className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
                  {ya ? 'Agregado' : 'Agregar'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
