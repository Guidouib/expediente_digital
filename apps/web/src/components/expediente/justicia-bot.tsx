'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp, Bot, Paperclip, RotateCcw, Sparkles, X } from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';
import type { JusticiaBotController } from '@/hooks/use-justicia-bot';
import { cn } from '@/lib/utils';

const SUGERENCIAS = ['Resume las actuaciones', '¿En qué etapa está?', '¿Hay audiencias programadas?', '¿Quiénes son las partes?'];

/** Markdown mínimo: **negrita**, _cursiva_ y listas con "- ". */
function Formato({ texto }: { texto: string }) {
  const inline = (linea: string) =>
    linea.split(/(\*\*[^*]+\*\*|_[^_]+_)/g).map((t, i) =>
      t.startsWith('**') && t.endsWith('**') ? (
        <strong key={i} className="font-semibold text-slate-900">
          {t.slice(2, -2)}
        </strong>
      ) : t.startsWith('_') && t.endsWith('_') && t.length > 2 ? (
        <em key={i} className="text-xs not-italic text-slate-500">
          {t.slice(1, -1)}
        </em>
      ) : (
        <Fragment key={i}>{t}</Fragment>
      ),
    );

  const bloques: React.ReactNode[] = [];
  let lista: string[] = [];
  const cerrarLista = () => {
    if (lista.length) {
      bloques.push(
        <ul key={`l${bloques.length}`} className="ml-4 list-disc space-y-1 marker:text-violet-400">
          {lista.map((l, i) => (
            <li key={i}>{inline(l)}</li>
          ))}
        </ul>,
      );
      lista = [];
    }
  };
  for (const linea of texto.split('\n')) {
    if (linea.startsWith('- ')) lista.push(linea.slice(2));
    else {
      cerrarLista();
      if (linea.trim()) bloques.push(<p key={`p${bloques.length}`}>{inline(linea)}</p>);
    }
  }
  cerrarLista();
  return <div className="space-y-2">{bloques}</div>;
}

export function JusticiaBotChat({ bot, className }: { bot: JusticiaBotController; className?: string }) {
  const [texto, setTexto] = useState('');
  const finRef = useRef<HTMLDivElement>(null);
  const archivoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    finRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [bot.mensajes, bot.pensando]);

  const enviar = () => {
    bot.preguntar(texto);
    setTexto('');
  };

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4" aria-live="polite" aria-busy={bot.ocupado}>
        {bot.mensajes.length === 0 && (
          <div className="py-6 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-linear-to-br from-violet-500 to-violet-700 text-white shadow-lg shadow-indigo-500/25">
              <Sparkles className="size-5" aria-hidden />
            </span>
            <p className="mt-3 text-base font-semibold text-slate-900">Pregunte sobre este expediente</p>
            <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">
              JusticiaBot resume actuaciones, explica la etapa procesal y analiza los anexos.
            </p>
          </div>
        )}

        {bot.mensajes.map((m) => (
          <motion.div
            key={m.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn('flex gap-2.5', m.rol === 'usuario' && 'justify-end')}
          >
            {m.rol === 'asistente' && (
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-linear-to-br from-violet-500 to-violet-700 text-white">
                <Bot className="size-4" aria-hidden />
              </span>
            )}
            <div
              className={cn(
                'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                m.rol === 'usuario' ? 'rounded-br-md bg-slate-800 text-white' : 'rounded-tl-md border border-violet-100 bg-white text-slate-700 shadow-sm',
              )}
            >
              {m.adjunto && (
                <span className="mb-1.5 flex items-center gap-1.5 rounded-md bg-white/15 px-2 py-1 font-mono text-xs">
                  <Paperclip className="size-3" aria-hidden /> {m.adjunto}
                </span>
              )}
              {m.rol === 'asistente' ? <Formato texto={m.contenido} /> : m.contenido}
            </div>
          </motion.div>
        ))}

        {bot.pensando && (
          <div className="flex items-center gap-2.5" aria-label="JusticiaBot está escribiendo">
            <span className="grid size-7 place-items-center rounded-lg bg-linear-to-br from-violet-500 to-violet-700 text-white">
              <Bot className="size-4" aria-hidden />
            </span>
            <span className="flex gap-1 rounded-2xl border border-violet-100 bg-white px-3.5 py-3">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="size-1.5 rounded-full bg-violet-500"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
                />
              ))}
            </span>
          </div>
        )}
        <div ref={finRef} />
      </div>

      <div className="border-t border-violet-100 bg-white/80 p-3">
        <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {SUGERENCIAS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={bot.ocupado}
              onClick={() => bot.preguntar(s)}
              className="shrink-0 rounded-full border border-violet-300 bg-violet-50 px-3 py-1 text-xs font-medium text-violet-800 transition hover:bg-violet-100 disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
          className="flex items-end gap-2 rounded-xl border border-slate-300 bg-white p-1.5 focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-500/15"
        >
          <input
            ref={archivoRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) bot.adjuntar(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => archivoRef.current?.click()}
            disabled={bot.ocupado}
            className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
            aria-label="Adjuntar documento"
          >
            <Paperclip className="size-4" />
          </button>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                enviar();
              }
            }}
            rows={1}
            placeholder="Escriba su pregunta"
            aria-label="Pregunta para JusticiaBot"
            className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-2 text-sm outline-none placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={bot.ocupado || !texto.trim()}
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-violet-600 text-white transition hover:bg-violet-700 disabled:bg-slate-200 disabled:text-slate-400"
            aria-label="Enviar pregunta"
          >
            <ArrowUp className="size-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

/** Panel lateral colapsable. Cierra con Esc. */
export function JusticiaBotDrawer({
  bot,
  abierto,
  onAbrir,
  onCerrar,
  codigo,
}: {
  bot: JusticiaBotController;
  abierto: boolean;
  onAbrir: () => void;
  onCerrar: () => void;
  codigo: string;
}) {
  useEffect(() => {
    if (!abierto) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [abierto, onCerrar]);

  return (
    <>
      <AnimatePresence>
        {!abierto && (
          <motion.button
            type="button"
            onClick={onAbrir}
            initial={{ opacity: 0, y: 16, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.9 }}
            className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-violet-600 py-3 pl-4 pr-5 text-sm font-semibold text-white shadow-lg shadow-violet-700/40 transition hover:bg-violet-500"
          >
            <Sparkles className="size-4" aria-hidden />
            JusticiaBot
            {bot.mensajes.length > 0 && <span className="size-2 rounded-full bg-emerald-400" aria-label="Conversación activa" />}
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {abierto && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCerrar}
              aria-hidden
            />
            <motion.aside
              role="dialog"
              aria-label="Asistente JusticiaBot"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 36 }}
              className="bot-surface fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-violet-100 shadow-2xl shadow-indigo-900/10 sm:w-[440px]"
            >
                            <header className="relative flex items-center gap-3 overflow-hidden bg-slate-900 border-b-2 border-violet-500 px-4 py-4 text-white">
                <span aria-hidden className="pointer-events-none absolute -right-10 -top-16 size-40 rounded-full bg-violet-600/40 blur-2xl" />
                <span className="relative grid size-10 place-items-center rounded-xl bg-white/10 text-violet-200 ring-1 ring-inset ring-white/20">
                  <Sparkles className="size-5" aria-hidden />
                </span>
                <div className="relative min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-semibold text-white">
                    JusticiaBot
                    <span className="rounded-full bg-violet-400/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-200 ring-1 ring-inset ring-violet-300/30">
                      Asistente IA
                    </span>
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-400">{codigo}</p>
                </div>
                {bot.mensajes.length > 0 && (
                  <button
                    type="button"
                    onClick={bot.reiniciar}
                    className="relative grid size-8 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
                    aria-label="Nueva conversación"
                    title="Nueva conversación"
                  >
                    <RotateCcw className="size-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCerrar}
                  className="relative grid size-8 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
                  aria-label="Cerrar JusticiaBot"
                >
                  <X className="size-4" />
                </button>
              </header>
              <JusticiaBotChat bot={bot} className="flex-1" />
              <p className="border-t border-violet-100 bg-white/80 px-4 py-2 text-center text-[11px] text-slate-500">
                Respuestas orientativas generadas por IA. No sustituyen la lectura del expediente ni el consejo de un abogado.
              </p>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
