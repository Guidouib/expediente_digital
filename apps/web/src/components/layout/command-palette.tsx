'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { CornerDownLeft, FolderOpen, History, Loader2, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { EstadoBadge } from '@/components/ui/estado-badge';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useRecientes } from '@/hooks/use-recientes';
import { buscarExpedientes } from '@/lib/api';
import { normalizarCodigo, pareceCodigo } from '@/lib/codigo';
import type { EstadoExpediente } from '@/lib/types';
import { ui } from '@/lib/ui';
import { cn } from '@/lib/utils';

interface Opcion {
  codigo: string;
  materia: string;
  estado: EstadoExpediente;
  detalle?: string;
}

/** Salto directo a un expediente por número, materia o nombre de una parte (Ctrl/⌘ + K). */
export function CommandPalette({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  return <AnimatePresence>{abierto && <Paleta onCerrar={onCerrar} />}</AnimatePresence>;
}

function Paleta({ onCerrar }: { onCerrar: () => void }) {
  const ids = useId();
  const router = useRouter();
  const recientes = useRecientes();
  const inputRef = useRef<HTMLInputElement>(null);
  const [termino, setTermino] = useState('');
  const [resultados, setResultados] = useState<Opcion[] | null>(null);
  const [cargando, setCargando] = useState(false);
  const [activo, setActivo] = useState(0);

  const diferido = useDebouncedValue(termino.trim(), 250);
  const buscando = diferido.length >= 2;

  useEffect(() => {
    if (!buscando) return;
    const ctrl = new AbortController();
    const criterios = pareceCodigo(diferido) ? { codigo: normalizarCodigo(diferido) } : { q: diferido };
    setCargando(true);
    buscarExpedientes(criterios, ctrl.signal)
      .then((r) => {
        setResultados(
          r.items.map((e) => ({
            codigo: e.codigo,
            materia: e.materia,
            estado: e.estado,
            detalle: e.partesPrincipales.map((p) => p.nombreCompleto).join(' · '),
          })),
        );
        setActivo(0);
      })
      .catch((err: unknown) => {
        if ((err as Error).name !== 'AbortError') setResultados([]);
      })
      .finally(() => !ctrl.signal.aborted && setCargando(false));
    return () => ctrl.abort();
  }, [diferido, buscando]);

  useEffect(() => {
    inputRef.current?.focus();
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previo;
    };
  }, []);

  const opciones: Opcion[] = buscando ? (resultados ?? []) : recientes;
  const abrir = (o: Opcion) => {
    onCerrar();
    router.push(`/expedientes/${o.codigo}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onCerrar();
    else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActivo((i) => Math.min(i + 1, opciones.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActivo((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && opciones[activo]) {
      e.preventDefault();
      abrir(opciones[activo]);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center p-4 pt-[12vh]" onKeyDown={onKeyDown}>
      <motion.div
        className="absolute inset-0 bg-slate-900/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onCerrar}
        aria-hidden
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Ir a un expediente"
        initial={{ opacity: 0, y: -8, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.98, transition: { duration: 0.12 } }}
        className="relative w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4">
          {cargando ? (
            <Loader2 className="size-5 shrink-0 animate-spin text-sello-600" aria-hidden />
          ) : (
            <Search className="size-5 shrink-0 text-slate-400" aria-hidden />
          )}
          <input
            ref={inputRef}
            value={termino}
            onChange={(e) => setTermino(e.target.value)}
            placeholder="Número de expediente, materia o nombre"
            role="combobox"
            aria-expanded={opciones.length > 0}
            aria-controls={`${ids}-lista`}
            aria-activedescendant={opciones[activo] ? `${ids}-${activo}` : undefined}
            autoComplete="off"
            spellCheck={false}
            className="h-14 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400"
          />
          <kbd className={ui.kbd}>Esc</kbd>
        </div>

        <div className="max-h-[min(420px,60vh)] overflow-y-auto p-2">
          {!buscando && (
            <p className={cn(ui.sectionLabel, 'flex items-center gap-1.5 px-2 pb-1.5 pt-1')}>
              <History className="size-3.5" aria-hidden />
              {recientes.length ? 'Vistos recientemente' : 'Escriba al menos dos caracteres'}
            </p>
          )}
          {buscando && !cargando && resultados?.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-slate-500">
              Ningún expediente coincide con <span className="font-semibold text-slate-700">“{diferido}”</span>.
            </p>
          )}
          <ul id={`${ids}-lista`} role="listbox" aria-label="Expedientes">
            {opciones.map((o, i) => (
              <li
                key={o.codigo}
                id={`${ids}-${i}`}
                role="option"
                aria-selected={i === activo}
                onMouseEnter={() => setActivo(i)}
                onClick={() => abrir(o)}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5',
                  i === activo ? 'bg-sello-50' : 'hover:bg-slate-50',
                )}
              >
                <FolderOpen className={cn('size-4 shrink-0', i === activo ? 'text-sello-700' : 'text-slate-400')} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-xs text-slate-500">{o.codigo}</p>
                  <p className="truncate text-sm font-semibold text-slate-900">{o.materia}</p>
                  {o.detalle && <p className="truncate text-xs text-slate-500">{o.detalle}</p>}
                </div>
                <EstadoBadge estado={o.estado} size="sm" />
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center gap-4 border-t border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <kbd className={ui.kbd}>↑</kbd>
            <kbd className={ui.kbd}>↓</kbd> moverse
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className={ui.kbd}>
              <CornerDownLeft className="inline size-3" aria-label="Enter" />
            </kbd>
            abrir
          </span>
        </div>
      </motion.div>
    </div>
  );
}
