'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Building, CalendarClock, Check, Fingerprint, Landmark, Loader2, ShieldCheck } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { consultarFicha, PASOS_CONSULTA, type Ficha, type FichaEmpresa, type FichaPersona } from '@/lib/interop';
import { ROL_LABEL } from '@/lib/constants';
import type { ExpedienteDetalle } from '@/lib/types';
import { cn, formatFecha, formatFechaHora, formatRelativo, iniciales } from '@/lib/utils';

type Vista = 'identidad' | 'sede';
type Consulta = { fase: 'inicial' } | { fase: 'consultando'; paso: number } | { fase: 'lista'; ficha: Ficha } | { fase: 'error' };

interface Props {
  expediente: ExpedienteDetalle;
  parteId: string;
  onParteChange: (id: string) => void;
}

export function InteropPanel({ expediente, parteId, onParteChange }: Props) {
  const [vista, setVista] = useState<Vista>('identidad');

  return (
    <section aria-labelledby="titulo-interop" className="overflow-hidden rounded-xl border border-slate-300/70 bg-slate-200/60 shadow-sm">
      <header className="flex items-center justify-between gap-2 border-b border-slate-300/70 px-5 py-4">
        <h2 id="titulo-interop" className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <span className="grid size-8 place-items-center rounded-lg bg-sello-700 text-white shadow-sm">
            <ShieldCheck className="size-4" aria-hidden />
          </span>
          Interoperabilidad
        </h2>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
          Datos simulados
        </span>
      </header>

      <div className="m-4 mb-3 flex gap-1 rounded-lg bg-slate-300/60 p-1" role="tablist" aria-label="Servicios consultables">
        {(
          [
            ['identidad', 'Ficha de identidad', Fingerprint],
            ['sede', 'Sede judicial', Landmark],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            role="tab"
            aria-selected={vista === id}
            onClick={() => setVista(id)}
            className={cn(
              'relative flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition',
              vista === id ? 'text-sello-800' : 'text-slate-600 hover:text-slate-900',
            )}
          >
            {vista === id && (
              <motion.span layoutId="interop-tab" className="absolute inset-0 rounded-md bg-white shadow-md ring-1 ring-slate-900/5" />
            )}
            <Icon className="relative size-3.5" aria-hidden />
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>

      <div className="px-4 pb-5" role="tabpanel">
        {vista === 'identidad' ? (
          <ConsultaIdentidad expediente={expediente} parteId={parteId} onParteChange={onParteChange} />
        ) : (
          <SedeJudicial expediente={expediente} />
        )}
      </div>
    </section>
  );
}

function ConsultaIdentidad({ expediente, parteId, onParteChange }: Props) {
  const id = useId();
  const parte = expediente.partes.find((p) => p.id === parteId) ?? expediente.partes[0];
  const [consulta, setConsulta] = useState<Consulta>({ fase: 'inicial' });
  const controller = useRef<AbortController | null>(null);

  // Cambiar de parte cancela la consulta en curso y limpia la ficha anterior.
  useEffect(() => {
    controller.current?.abort();
    setConsulta({ fase: 'inicial' });
  }, [parte.id]);
  useEffect(() => () => controller.current?.abort(), []);

  const consultar = async () => {
    controller.current?.abort();
    const c = new AbortController();
    controller.current = c;
    try {
      const ficha = await consultarFicha(parte, (paso) => setConsulta({ fase: 'consultando', paso }), c.signal);
      setConsulta({ fase: 'lista', ficha });
    } catch {
      if (!c.signal.aborted) setConsulta({ fase: 'error' });
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={`${id}-parte`} className="mb-1.5 block text-sm font-medium text-slate-700">
          Parte procesal
        </label>
        <select
          id={`${id}-parte`}
          value={parte.id}
          onChange={(e) => onParteChange(e.target.value)}
          className="h-10 w-full min-w-0 truncate rounded-lg border border-slate-300 bg-white px-3 text-sm shadow-xs outline-none focus:border-sello-600 focus:ring-4 focus:ring-sello-600/15"
        >
          {expediente.partes.map((p) => (
            <option key={p.id} value={p.id}>
              {ROL_LABEL[p.rol]}: {p.nombreCompleto}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={consultar}
        disabled={consulta.fase === 'consultando'}
        className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-sello-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-sello-800 disabled:opacity-70"
      >
        {consulta.fase === 'consultando' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Fingerprint className="size-4" aria-hidden />}
        Consultar {parte.tipoDocumento === 'RUC' ? 'RUC' : 'DNI'} {parte.numeroDocumento}
      </button>

      <AnimatePresence mode="wait">
        {consulta.fase === 'consultando' && (
          <motion.ol
            key="pasos"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-2 rounded-xl bg-slate-50 p-3"
            aria-live="polite"
          >
            {PASOS_CONSULTA.map((paso, i) => (
              <li key={paso} className={cn('flex items-center gap-2 text-xs', i > consulta.paso ? 'text-slate-400' : 'text-slate-700')}>
                {i < consulta.paso ? (
                  <Check className="size-3.5 text-emerald-600" aria-hidden />
                ) : i === consulta.paso ? (
                  <Loader2 className="size-3.5 animate-spin text-sello-600" aria-hidden />
                ) : (
                  <span className="size-3.5 rounded-full border border-slate-300" aria-hidden />
                )}
                {paso}
              </li>
            ))}
          </motion.ol>
        )}
        {consulta.fase === 'lista' && (
          <motion.div key="ficha" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {consulta.ficha.tipo === 'PERSONA' ? <FichaPersonaCard ficha={consulta.ficha} /> : <FichaEmpresaCard ficha={consulta.ficha} />}
          </motion.div>
        )}
        {consulta.fase === 'error' && (
          <motion.p key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-lg bg-red-50 p-3 text-xs text-red-800">
            El servicio de identidad no respondió. Vuelva a consultar en unos segundos.
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function Campo({ label, valor, mono }: { label: string; valor: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</dt>
      <dd className={cn('text-xs font-medium text-slate-800', mono && 'font-mono')}>{valor}</dd>
    </div>
  );
}

function FichaPersonaCard({ ficha }: { ficha: FichaPersona }) {
  return (
    <article className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between bg-sello-900 px-3 py-2 text-white">
        <span className="font-display text-[11px] font-semibold uppercase tracking-[0.14em]">Ficha de identidad</span>
        <span className="text-[10px] text-sello-200">Fuente: RENIEC (simulado)</span>
      </div>
      <div className="flex gap-3 p-3">
        <div
          className="grid h-24 w-20 shrink-0 place-items-center rounded-md bg-sello-50 font-display text-xl font-semibold text-sello-700 ring-1 ring-sello-200"
          style={{ backgroundImage: 'repeating-linear-gradient(135deg, transparent 0 6px, rgb(31 79 191 / 0.06) 6px 7px)' }}
          aria-hidden
        >
          {iniciales(`${ficha.apellidos}, ${ficha.nombres}`)}
        </div>
        <dl className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-2">
          <div className="col-span-2">
            <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">DNI</dt>
            <dd className="font-mono text-base font-semibold tracking-wider text-tinta">
              {ficha.dni}
              <span className="text-slate-400">-{ficha.digitoVerificacion}</span>
            </dd>
          </div>
          <div className="col-span-2">
            <Campo label="Apellidos" valor={ficha.apellidos} />
          </div>
          <div className="col-span-2">
            <Campo label="Nombres" valor={ficha.nombres || '—'} />
          </div>
        </dl>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 p-3">
        <Campo label="Nacimiento" valor={formatFecha(ficha.fechaNacimiento)} />
        <Campo label="Sexo" valor={ficha.sexo} />
        <Campo label="Estado civil" valor={ficha.estadoCivil} />
        <Campo label="Restricciones" valor={ficha.restricciones} />
        <div className="col-span-2">
          <Campo label="Ubigeo" valor={ficha.ubigeo} />
        </div>
        <div className="col-span-2">
          <Campo label="Dirección" valor={ficha.direccion} />
        </div>
        <Campo label="Emisión" valor={formatFecha(ficha.fechaEmision)} />
        <Campo label="Caducidad" valor={formatFecha(ficha.fechaCaducidad)} />
      </dl>
    </article>
  );
}

function FichaEmpresaCard({ ficha }: { ficha: FichaEmpresa }) {
  return (
    <article className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between bg-sello-900 px-3 py-2 text-white">
        <span className="font-display text-[11px] font-semibold uppercase tracking-[0.14em]">Ficha RUC</span>
        <span className="text-[10px] text-sello-200">Fuente: SUNAT (simulado)</span>
      </div>
      <div className="flex items-start gap-3 p-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-sello-50 text-sello-700 ring-1 ring-sello-200">
          <Building className="size-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-mono text-base font-semibold tracking-wider text-tinta">{ficha.ruc}</p>
          <p className="text-xs font-semibold text-slate-800">{ficha.razonSocial}</p>
          <div className="mt-1.5 flex gap-1.5">
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">{ficha.estado}</span>
            <span
              className={cn(
                'rounded px-1.5 py-0.5 text-[10px] font-bold ring-1',
                ficha.condicion === 'HABIDO' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-red-50 text-red-700 ring-red-200',
              )}
            >
              {ficha.condicion}
            </span>
          </div>
        </div>
      </div>
      <dl className="grid gap-y-2 border-t border-slate-100 p-3">
        <Campo label="Tipo de contribuyente" valor={ficha.tipoContribuyente} />
        <Campo label="Actividad económica" valor={ficha.actividad} />
        <Campo label="Domicilio fiscal" valor={ficha.domicilioFiscal} />
        <Campo label="Inicio de actividades" valor={formatFecha(ficha.inicioActividades)} />
      </dl>
    </article>
  );
}

function SedeJudicial({ expediente: e }: { expediente: ExpedienteDetalle }) {
  const proxima = e.actuaciones
    .filter((a) => a.tipo === 'AUDIENCIA' && new Date(a.fecha).getTime() > Date.now())
    .sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  const notificaciones = e.actuaciones.filter((a) => a.tipo === 'NOTIFICACION').length;

  return (
    <div className="space-y-3">
      {proxima ? (
        <div className="rounded-lg border border-sky-200 bg-sky-50 p-3">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-700">
            <CalendarClock className="size-3.5" aria-hidden /> Próxima audiencia · {formatRelativo(proxima.fecha)}
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{proxima.titulo}</p>
          <p className="text-xs text-slate-600">{formatFechaHora(proxima.fecha)}</p>
        </div>
      ) : (
        <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">No hay audiencias programadas.</p>
      )}
      <dl className="grid gap-2.5 rounded-lg border border-slate-200 bg-white p-3">
        <Campo label="Órgano jurisdiccional" valor={e.organoJurisdiccional} />
        <Campo label="Juez" valor={e.juez ?? 'No asignado'} />
        <Campo label="Secretario" valor={e.secretario ?? 'No asignado'} />
        <Campo label="Sede" valor="Módulo judicial integrado · Puno" />
        <Campo label="Atención al público" valor="Lunes a viernes, 08:00 a 16:45" />
        <Campo label="Notificaciones electrónicas" valor={`${notificaciones} registradas`} />
      </dl>
    </div>
  );
}
