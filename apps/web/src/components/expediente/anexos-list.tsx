'use client';

import { Download, Eye, FileText, Sparkles } from 'lucide-react';
import { urlDocumento } from '@/lib/api';
import type { Actuacion, Anexo } from '@/lib/types';
import { cn, formatBytes, formatFecha } from '@/lib/utils';

interface Props {
  anexos: Anexo[];
  actuaciones: Actuacion[];
  onVer: (anexo: Anexo, actuacion: Actuacion) => void;
  onResumir: (actuacion: Actuacion) => void;
}

const boton = 'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold ring-1 ring-inset transition';

export function AnexosList({ anexos, actuaciones, onVer, onResumir }: Props) {
  if (anexos.length === 0) {
    return <p className="rounded-xl border border-dashed border-slate-300 py-10 text-center text-sm text-slate-600">Este expediente no tiene anexos digitalizados.</p>;
  }

  const porId = new Map(actuaciones.map((a) => [a.id, a]));

  return (
    <ul className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <li aria-hidden className="hidden border-b border-slate-300 bg-slate-200/70 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-600 md:block">
        Documento · actuación vinculada
      </li>
      {anexos.map((x) => {
        const actuacion = x.actuacionId ? porId.get(x.actuacionId) : undefined;
        return (
          <li key={x.id} className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3 transition last:border-b-0 even:bg-slate-50 hover:bg-orange-50/50 md:flex-nowrap">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-orange-100 text-orange-600 shadow-xs ring-1 ring-inset ring-orange-200">
              <FileText className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-800">{actuacion?.titulo ?? x.nombre}</p>
              <p className="truncate text-xs text-slate-500">
                <span className="font-mono">{x.nombre}</span> · {formatFecha(x.createdAt)} · {formatBytes(x.tamanoBytes)}
              </p>
            </div>
            <div className="flex w-full gap-1.5 md:w-auto">
              {actuacion && (
                <button type="button" onClick={() => onVer(x, actuacion)} className={cn(boton, 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-100')}>
                  <Eye className="size-3.5" aria-hidden /> Ver
                </button>
              )}
              <a href={urlDocumento(x.id, { descarga: true })} download={x.nombre} className={cn(boton, 'bg-white text-slate-700 ring-slate-300 hover:bg-slate-100')}>
                <Download className="size-3.5" aria-hidden /> Descargar
              </a>
              {actuacion && (
                <button type="button" onClick={() => onResumir(actuacion)} className={cn(boton, 'bg-violet-100 text-violet-800 ring-violet-300 hover:bg-violet-200')}>
                  <Sparkles className="size-3.5" aria-hidden /> Resumir
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
