'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ChevronDown, CircleAlert, Search, SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { CodigoAnatomia } from '@/components/ui/codigo-anatomia';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { normalizarCodigo, pareceCodigo } from '@/lib/codigo';
import { ESPECIALIDAD_LABEL, ESPECIALIDADES, ESTADO_META } from '@/lib/constants';
import type { CriteriosBusqueda } from '@/lib/types';
import { ui } from '@/lib/ui';
import { cn, validarDocumento } from '@/lib/utils';

interface Props {
  criterios: CriteriosBusqueda;
  organos: string[];
  onPatch: (patch: Partial<CriteriosBusqueda>) => void;
  onLimpiar: () => void;
}

const ANIO_ACTUAL = new Date().getFullYear();
const ANIOS = Array.from({ length: 9 }, (_, i) => ANIO_ACTUAL - i);

export function AdvancedSearch({ criterios, organos, onPatch, onLimpiar }: Props) {
  const ids = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const terminoExterno = criterios.codigo ?? criterios.q ?? '';
  const documentoExterno = criterios.documento ?? '';
  const [termino, setTermino] = useState(terminoExterno);
  const [documento, setDocumento] = useState(documentoExterno);

  const filtrosSecundarios = [criterios.documento, criterios.anio, criterios.especialidad].filter(Boolean).length;
  const [abierto, setAbierto] = useState(filtrosSecundarios > 0);

  // Últimos valores enviados: distinguen un cambio externo (Limpiar, Atrás) de nuestro propio commit.
  const ultimoTermino = useRef(terminoExterno);
  const ultimoDocumento = useRef(documentoExterno);
  const onPatchRef = useRef(onPatch);
  useEffect(() => {
    onPatchRef.current = onPatch;
  });

  useEffect(() => {
    if (terminoExterno !== ultimoTermino.current) {
      ultimoTermino.current = terminoExterno;
      setTermino(terminoExterno);
    }
  }, [terminoExterno]);

  useEffect(() => {
    if (documentoExterno !== ultimoDocumento.current) {
      ultimoDocumento.current = documentoExterno;
      setDocumento(documentoExterno);
    }
  }, [documentoExterno]);

  const esCodigo = pareceCodigo(termino);
  const validacion = validarDocumento(documento);

  const confirmarTermino = useCallback((raw: string) => {
    const limpio = raw.trim();
    const valor = pareceCodigo(limpio) ? normalizarCodigo(limpio) : limpio;
    if (valor === ultimoTermino.current) return;
    ultimoTermino.current = valor;
    onPatchRef.current(pareceCodigo(valor) ? { codigo: valor, q: undefined } : { q: valor || undefined, codigo: undefined });
  }, []);

  const confirmarDocumento = useCallback((raw: string) => {
    const v = validarDocumento(raw);
    if (v.estado !== 'valido' && v.estado !== 'vacio') return;
    const valor = raw.trim();
    if (valor === ultimoDocumento.current) return;
    ultimoDocumento.current = valor;
    onPatchRef.current({ documento: valor || undefined });
  }, []);

  const terminoDiferido = useDebouncedValue(termino, 400);
  const documentoDiferido = useDebouncedValue(documento, 400);
  useEffect(() => confirmarTermino(terminoDiferido), [terminoDiferido, confirmarTermino]);
  useEffect(() => confirmarDocumento(documentoDiferido), [documentoDiferido, confirmarDocumento]);

  // Atajo "/" para enfocar el buscador desde cualquier parte de la página.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key !== '/' || el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const chips: { clave: string; tipo: string; valor: string; quitar: () => void }[] = [];
  if (criterios.codigo) chips.push({ clave: 'codigo', tipo: 'Expediente', valor: criterios.codigo, quitar: () => onPatch({ codigo: undefined }) });
  if (criterios.q) chips.push({ clave: 'q', tipo: 'Texto', valor: criterios.q, quitar: () => onPatch({ q: undefined }) });
  if (criterios.estado)
    chips.push({ clave: 'est', tipo: 'Estado', valor: ESTADO_META[criterios.estado].label, quitar: () => onPatch({ estado: undefined }) });
  if (criterios.documento)
    chips.push({
      clave: 'doc',
      tipo: criterios.documento.length === 8 ? 'DNI' : 'RUC',
      valor: criterios.documento,
      quitar: () => onPatch({ documento: undefined }),
    });
  if (criterios.anio) chips.push({ clave: 'anio', tipo: 'Año', valor: String(criterios.anio), quitar: () => onPatch({ anio: undefined }) });
  if (criterios.especialidad)
    chips.push({
      clave: 'esp',
      tipo: 'Especialidad',
      valor: ESPECIALIDAD_LABEL[criterios.especialidad],
      quitar: () => onPatch({ especialidad: undefined }),
    });
  if (criterios.organo) chips.push({ clave: 'org', tipo: 'Juzgado', valor: criterios.organo, quitar: () => onPatch({ organo: undefined }) });

  return (
    <section className="overflow-hidden rounded-xl border border-white/20 bg-white shadow-lg shadow-sello-950/30" aria-label="Búsqueda de expedientes">
      <form
        role="search"
        className="p-4 sm:p-5"
        onSubmit={(e) => {
          e.preventDefault();
          confirmarTermino(termino);
          confirmarDocumento(documento);
        }}
      >
        <div className="flex flex-col gap-3 lg:flex-row">
          <label htmlFor={`${ids}-q`} className="sr-only">
            Número de expediente, materia o nombre de una parte
          </label>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              ref={inputRef}
              id={`${ids}-q`}
              value={termino}
              onChange={(e) => setTermino(e.target.value)}
              placeholder="Ej. 00221-2026-0-2101-JR-CI-01, desalojo o Quispe"
              autoComplete="off"
              spellCheck={false}
              className={cn(
                'h-12 w-full rounded-lg border border-slate-300 bg-white pl-12 pr-28 text-base text-slate-900 shadow-xs outline-none transition placeholder:text-slate-400 focus:border-sello-600 focus:ring-4 focus:ring-sello-600/15 sm:h-14',
                esCodigo && 'font-mono tracking-tight',
              )}
            />
            <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-2">
              {termino.trim() && (
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                    esCodigo ? 'bg-sello-50 text-sello-700' : 'bg-slate-100 text-slate-600',
                  )}
                >
                  {esCodigo ? 'Número' : 'Texto'}
                </span>
              )}
              {termino ? (
                <button
                  type="button"
                  onClick={() => {
                    setTermino('');
                    confirmarTermino('');
                    inputRef.current?.focus();
                  }}
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Borrar búsqueda"
                >
                  <X className="size-4" />
                </button>
              ) : (
                <kbd className={cn(ui.kbd, 'hidden sm:block')}>/</kbd>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex">
            <label htmlFor={`${ids}-org`} className="sr-only">
              Juzgado
            </label>
            <select
              id={`${ids}-org`}
              value={criterios.organo ?? ''}
              onChange={(e) => onPatch({ organo: e.target.value || undefined })}
              className={cn(
                ui.select,
                'col-span-2 h-12 truncate font-medium sm:h-14 sm:w-56 lg:w-52 xl:w-60',
                criterios.organo && 'border-sello-600 bg-sello-50 text-sello-900',
              )}
            >
              <option value="">Todos los juzgados</option>
              {criterios.organo && !organos.includes(criterios.organo) && <option value={criterios.organo}>{criterios.organo}</option>}
              {organos.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setAbierto((v) => !v)}
              aria-expanded={abierto}
              aria-controls={`${ids}-panel`}
              className={cn(
                ui.btn,
                ui.btnSecondary,
                'h-12 sm:h-14 sm:px-5',
                abierto && 'border-sello-300 bg-sello-50 text-sello-800 hover:bg-sello-50',
              )}
            >
              <SlidersHorizontal className="size-4" aria-hidden />
              Filtros
              {filtrosSecundarios > 0 && (
                <span className="grid size-5 place-items-center rounded-full bg-sello-700 text-[11px] text-white">{filtrosSecundarios}</span>
              )}
              <ChevronDown className={cn('size-4 text-slate-400 transition-transform', abierto && 'rotate-180')} aria-hidden />
            </button>
            <button type="submit" className={cn(ui.btn, 'h-12 bg-emerald-700 text-white shadow-md shadow-emerald-900/20 hover:bg-emerald-800 sm:h-14 sm:px-7')}>
              <Search className="size-4" aria-hidden /> Buscar
            </button>
          </div>
        </div>

        {/* Lectura en vivo del número mientras se escribe */}
        <AnimatePresence initial={false}>
          {esCodigo && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <CodigoAnatomia codigo={termino} variant="live" className="px-1 pt-4" />
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      {/* Filtros secundarios */}
      <AnimatePresence initial={false}>
        {abierto && (
          <motion.div
            id={`${ids}-panel`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="grid gap-x-4 gap-y-5 border-t border-slate-200 bg-slate-100 px-4 py-5 sm:grid-cols-3 sm:px-5">
              <div>
                <label htmlFor={`${ids}-doc`} className="mb-1.5 block text-sm font-medium text-slate-700">
                  DNI o RUC de una parte
                </label>
                <input
                  id={`${ids}-doc`}
                  value={documento}
                  onChange={(e) => setDocumento(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  inputMode="numeric"
                  placeholder="8 u 11 dígitos"
                  aria-describedby={`${ids}-doc-ayuda`}
                  aria-invalid={validacion.estado === 'invalido'}
                  className={cn(
                    ui.input,
                    'font-mono',
                    validacion.estado === 'invalido' && 'border-red-400 focus:border-red-500 focus:ring-red-500/15',
                  )}
                />
                <p id={`${ids}-doc-ayuda`} className="mt-1.5 flex min-h-4 items-center gap-1 text-xs" aria-live="polite">
                  {validacion.estado === 'valido' && (
                    <span className="flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="size-3.5" aria-hidden /> {validacion.tipo} válido
                    </span>
                  )}
                  {validacion.estado === 'invalido' && (
                    <span className="flex items-center gap-1 text-red-700">
                      <CircleAlert className="size-3.5" aria-hidden /> {validacion.mensaje}
                    </span>
                  )}
                  {validacion.estado === 'incompleto' && <span className="text-slate-500">{validacion.mensaje}</span>}
                </p>
              </div>

              <Campo id={`${ids}-anio`} label="Año">
                <select
                  id={`${ids}-anio`}
                  value={criterios.anio ?? ''}
                  onChange={(e) => onPatch({ anio: e.target.value ? Number(e.target.value) : undefined })}
                  className={ui.select}
                >
                  <option value="">Todos los años</option>
                  {ANIOS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </Campo>

              <Campo id={`${ids}-esp`} label="Especialidad">
                <select
                  id={`${ids}-esp`}
                  value={criterios.especialidad ?? ''}
                  onChange={(e) => onPatch({ especialidad: (e.target.value || undefined) as CriteriosBusqueda['especialidad'] })}
                  className={ui.select}
                >
                  <option value="">Todas las especialidades</option>
                  {ESPECIALIDADES.map((esp) => (
                    <option key={esp} value={esp}>
                      {ESPECIALIDAD_LABEL[esp]}
                    </option>
                  ))}
                </select>
              </Campo>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 sm:px-5">
          <span className="mr-1 text-xs font-medium text-slate-500">Filtros activos:</span>
          {chips.map((chip) => (
            <button
              key={chip.clave}
              type="button"
              onClick={chip.quitar}
              aria-label={`Quitar filtro ${chip.tipo}: ${chip.valor}`}
              className="group inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-300 bg-white py-1 pl-3 pr-1.5 text-xs text-slate-700 transition hover:border-slate-400"
            >
              <span className="text-slate-500">{chip.tipo}:</span>
              <span className="truncate font-semibold">{chip.valor}</span>
              <X className="size-3.5 shrink-0 text-slate-400 group-hover:text-slate-700" aria-hidden />
            </button>
          ))}
          <button type="button" onClick={onLimpiar} className="ml-auto text-xs font-semibold text-sello-700 hover:underline">
            Limpiar todo
          </button>
        </div>
      )}
    </section>
  );
}

function Campo({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
    </div>
  );
}
