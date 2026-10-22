'use client';

import { useSyncExternalStore } from 'react';

/**
 * Valor persistido en localStorage y compartido entre componentes y pestañas.
 * Con useSyncExternalStore el servidor y la primera hidratación usan `inicial`,
 * así no hay desajustes de hidratación.
 */
export function crearStoreLocal<T>(clave: string, inicial: T) {
  const evento = `store:${clave}`;
  let crudo: string | null | undefined;
  let valor = inicial;

  const leer = (): T => {
    let actual: string | null = null;
    try {
      actual = localStorage.getItem(clave);
    } catch {
      return inicial;
    }
    if (actual !== crudo) {
      crudo = actual;
      try {
        valor = actual ? (JSON.parse(actual) as T) : inicial;
      } catch {
        valor = inicial;
      }
    }
    return valor;
  };

  const suscribir = (cb: () => void) => {
    const onStorage = (e: StorageEvent) => e.key === clave && cb();
    window.addEventListener('storage', onStorage);
    window.addEventListener(evento, cb);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(evento, cb);
    };
  };

  const escribir = (siguiente: T | ((prev: T) => T)) => {
    const nuevo = typeof siguiente === 'function' ? (siguiente as (prev: T) => T)(leer()) : siguiente;
    try {
      localStorage.setItem(clave, JSON.stringify(nuevo));
    } catch {
      // Almacenamiento no disponible (modo privado): el valor solo vive en memoria.
      valor = nuevo;
    }
    window.dispatchEvent(new Event(evento));
  };

  const usar = () => useSyncExternalStore(suscribir, leer, () => inicial);

  return { usar, escribir };
}
