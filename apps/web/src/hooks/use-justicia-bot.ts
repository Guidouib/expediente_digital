'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { analizarArchivo, detectarIntencion, responder, resumirActuacion } from '@/lib/justicia-bot';
import type { Actuacion, ExpedienteDetalle } from '@/lib/types';

export interface MensajeBot {
  id: string;
  rol: 'usuario' | 'asistente';
  contenido: string;
  adjunto?: string;
}

/**
 * Estado de la conversación con JusticiaBot. Se comparte entre el drawer lateral y la pestaña,
 * así ambas vistas muestran el mismo hilo. Simula el streaming token a token.
 */
export function useJusticiaBot(expediente: ExpedienteDetalle) {
  const [mensajes, setMensajes] = useState<MensajeBot[]>([]);
  const [pensando, setPensando] = useState(false);
  const [escribiendo, setEscribiendo] = useState(false);
  const timers = useRef<number[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  const emitir = useCallback((completo: string) => {
    const id = crypto.randomUUID();
    setPensando(true);
    const inicio = window.setTimeout(() => {
      setPensando(false);
      setEscribiendo(true);
      setMensajes((m) => [...m, { id, rol: 'asistente', contenido: '' }]);
      let i = 0;
      const paso = () => {
        i = Math.min(completo.length, i + 3 + Math.floor(Math.random() * 6));
        setMensajes((m) => m.map((x) => (x.id === id ? { ...x, contenido: completo.slice(0, i) } : x)));
        if (i < completo.length) timers.current.push(window.setTimeout(paso, 14));
        else setEscribiendo(false);
      };
      paso();
    }, 650);
    timers.current.push(inicio);
  }, []);

  const ocupado = pensando || escribiendo;

  const preguntar = useCallback(
    (texto: string) => {
      if (ocupado || !texto.trim()) return;
      setMensajes((m) => [...m, { id: crypto.randomUUID(), rol: 'usuario', contenido: texto.trim() }]);
      emitir(responder(expediente, detectarIntencion(texto)));
    },
    [expediente, emitir, ocupado],
  );

  const resumir = useCallback(
    (actuacion: Actuacion) => {
      if (ocupado) return;
      const n = String(actuacion.numero).padStart(3, '0');
      setMensajes((m) => [...m, { id: crypto.randomUUID(), rol: 'usuario', contenido: `Resume la actuación N.° ${n}: ${actuacion.titulo}` }]);
      emitir(resumirActuacion(expediente, actuacion));
    },
    [expediente, emitir, ocupado],
  );

  const adjuntar = useCallback(
    (archivo: File) => {
      if (ocupado) return;
      setMensajes((m) => [...m, { id: crypto.randomUUID(), rol: 'usuario', contenido: 'Revisa el documento adjunto.', adjunto: archivo.name }]);
      emitir(analizarArchivo(expediente, { nombre: archivo.name, tamano: archivo.size }));
    },
    [expediente, emitir, ocupado],
  );

  const reiniciar = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setMensajes([]);
    setPensando(false);
    setEscribiendo(false);
  }, []);

  return { mensajes, pensando, ocupado, preguntar, resumir, adjuntar, reiniciar };
}

export type JusticiaBotController = ReturnType<typeof useJusticiaBot>;
