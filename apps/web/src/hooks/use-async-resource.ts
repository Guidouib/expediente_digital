'use client';

import { useCallback, useEffect, useState } from 'react';

export type AsyncState<T> =
  | { status: 'loading'; data?: undefined; error?: undefined }
  | { status: 'success'; data: T; error?: undefined }
  | { status: 'error'; data?: undefined; error: string };

/**
 * Ejecuta `fetcher` cada vez que cambia `key`, cancelando la petición anterior
 * (AbortController) para evitar condiciones de carrera entre búsquedas.
 */
export function useAsyncResource<T>(key: string, fetcher: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    fetcher(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ status: 'success', data });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: 'error', error: err instanceof Error ? err.message : 'No se pudo completar la consulta.' });
      });
    return () => controller.abort();
    // `fetcher` se identifica por `key`; incluirlo forzaría una petición por render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, intento]);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);
  return { ...state, reintentar };
}
