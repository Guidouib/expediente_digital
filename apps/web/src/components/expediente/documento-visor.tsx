'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Download, ExternalLink, FileText, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { urlDocumento } from '@/lib/api';
import { TIPO_ACTUACION_META } from '@/lib/constants';
import type { Actuacion, Anexo } from '@/lib/types';
import { cn, formatBytes, formatFecha } from '@/lib/utils';

export interface DocumentoAbierto {
  anexo: Anexo;
  actuacion: Actuacion;
}

interface Props {
  documento: DocumentoAbierto | null;
  onCerrar: () => void;
  onResumir: (actuacion: Actuacion) => void;
}

/** Los navegadores móviles no muestran PDF incrustados: ahí se ofrece abrirlo directamente. */
function useVisorIncrustado(): boolean {
  const [incrustado, setIncrustado] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px), (pointer: coarse)');
    const actualizar = () => setIncrustado(!mq.matches);
    actualizar();
    mq.addEventListener('change', actualizar);
    return () => mq.removeEventListener('change', actualizar);
  }, []);
  return incrustado;
}

export function DocumentoVisor({ documento, onCerrar, onResumir }: Props) {
  const [cargando, setCargando] = useState(true);
  const cerrarRef = useRef<HTMLButtonElement>(null);
  const incrustado = useVisorIncrustado();
  const abierto = documento !== null;

  useEffect(() => {
    if (!abierto) return;
    setCargando(true);
    const previo = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cerrarRef.current?.focus();

    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      previo?.focus();
    };
  }, [abierto, documento?.anexo.id, onCerrar]);

  return (
    <AnimatePresence>
      {documento && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center p-0 sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-slate-900/60" onClick={onCerrar} aria-hidden />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="visor-titulo"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            className="relative flex h-dvh w-full max-w-5xl flex-col overflow-hidden bg-white shadow-2xl sm:h-[92dvh] sm:rounded-xl"
          >
            <Cabecera documento={documento} cerrarRef={cerrarRef} onCerrar={onCerrar} onResumir={onResumir} />

            <div className="relative min-h-0 flex-1 bg-slate-100">
              {incrustado ? (
                <>
                  {cargando && (
                    <div className="absolute inset-0 flex justify-center overflow-hidden p-6" aria-hidden>
                      <div className="w-full max-w-2xl space-y-3 rounded-md bg-white p-10 shadow-sm">
                        <Skeleton className="mx-auto h-5 w-1/2" />
                        <Skeleton className="mx-auto h-3 w-1/3" />
                        <Skeleton className="mt-8 h-3 w-full" />
                        <Skeleton className="h-3 w-full" />
                        <Skeleton className="h-3 w-5/6" />
                        <Skeleton className="mt-6 h-3 w-full" />
                        <Skeleton className="h-3 w-2/3" />
                      </div>
                    </div>
                  )}
                  <iframe
                    key={documento.anexo.id}
                    src={`${urlDocumento(documento.anexo.id)}#view=FitH&navpanes=0`}
                    title={`Documento ${documento.anexo.nombre}`}
                    onLoad={() => setCargando(false)}
                    className={cn('size-full border-0 transition-opacity', cargando ? 'opacity-0' : 'opacity-100')}
                  />
                </>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
                  <span className="grid size-16 place-items-center rounded-2xl bg-red-50 text-red-600">
                    <FileText className="size-8" aria-hidden />
                  </span>
                  <p className="font-mono text-sm text-slate-700">{documento.anexo.nombre}</p>
                  <p className="max-w-xs text-sm text-slate-500">Este dispositivo abre los PDF en su propio visor.</p>
                  <a
                    href={urlDocumento(documento.anexo.id)}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-2 rounded-lg bg-sello-700 px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    <ExternalLink className="size-4" aria-hidden /> Abrir documento
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Cabecera({
  documento: { anexo, actuacion },
  cerrarRef,
  onCerrar,
  onResumir,
}: {
  documento: DocumentoAbierto;
  cerrarRef: React.RefObject<HTMLButtonElement | null>;
  onCerrar: () => void;
  onResumir: (actuacion: Actuacion) => void;
}) {
  const meta = TIPO_ACTUACION_META[actuacion.tipo];
  const Icon = meta.icon;
  const boton =
    'inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold ring-1 ring-inset ring-slate-200 text-slate-700 transition hover:bg-slate-50';

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-full ring-1 ring-inset', meta.tono)}>
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500">
          <span className="font-mono">N.° {String(actuacion.numero).padStart(3, '0')}</span> · {meta.label} · {formatFecha(actuacion.fecha)}
        </p>
        <h2 id="visor-titulo" className="truncate font-semibold text-slate-900">
          {actuacion.titulo}
        </h2>
        <p className="truncate font-mono text-[11px] text-slate-400">
          {anexo.nombre} · {formatBytes(anexo.tamanoBytes)}
        </p>
      </div>

      <div className="flex w-full items-center gap-2 sm:w-auto">
        <a href={urlDocumento(anexo.id, { descarga: true })} download={anexo.nombre} className={cn(boton, 'flex-1 justify-center sm:flex-none')}>
          <Download className="size-4" aria-hidden /> Descargar
        </a>
        <a
          href={urlDocumento(anexo.id)}
          target="_blank"
          rel="noopener"
          className={cn(boton, 'hidden px-2.5 sm:inline-flex')}
          aria-label="Abrir en una pestaña nueva"
          title="Abrir en una pestaña nueva"
        >
          <ExternalLink className="size-4" />
        </a>
        <button
          type="button"
          onClick={() => onResumir(actuacion)}
          className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-3 text-sm font-semibold text-white transition hover:bg-violet-500 sm:flex-none"
        >
          <Sparkles className="size-4" aria-hidden /> Resumir
        </button>
        <button
          ref={cerrarRef}
          type="button"
          onClick={onCerrar}
          className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          aria-label="Cerrar visor"
        >
          <X className="size-5" />
        </button>
      </div>
    </header>
  );
}
