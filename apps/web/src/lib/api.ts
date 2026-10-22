import { mockBuscar, mockEstadisticas, mockNotificaciones, mockObtener, mockReporte } from './mock-repository';
import type { Notificacion } from './notificaciones';
import type { CriteriosBusqueda, Estadisticas, ExpedienteDetalle, ExpedienteResumen, Paginado, Reporte } from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...init?.headers },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
    const message = Array.isArray(body?.message) ? body.message.join('. ') : body?.message;
    throw new ApiError(res.status, message ?? `Error ${res.status} al consultar el servicio.`);
  }
  return res.json() as Promise<T>;
}

export function criteriosAParams(c: CriteriosBusqueda): URLSearchParams {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(c)) {
    if (v === undefined || v === null || v === '') continue;
    if (k === 'page' && v === 1) continue;
    params.set(k, String(v));
  }
  return params;
}

export function buscarExpedientes(c: CriteriosBusqueda, signal?: AbortSignal): Promise<Paginado<ExpedienteResumen>> {
  if (!API_URL) return mockBuscar(c, signal);
  return request(`/expedientes?${criteriosAParams(c)}`, { signal });
}

export async function obtenerExpediente(codigo: string): Promise<ExpedienteDetalle | null> {
  if (!API_URL) return mockObtener(codigo);
  try {
    return await request<ExpedienteDetalle>(`/expedientes/${encodeURIComponent(codigo)}`, { cache: 'no-store' });
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

/** URL del PDF de un anexo: en línea para el visor o como adjunto para descargar. */
export function urlDocumento(anexoId: string, { descarga = false } = {}): string {
  const base = API_URL
    ? `${API_URL}/api/v1/anexos/${encodeURIComponent(anexoId)}/contenido`
    : `/api/documentos/${encodeURIComponent(anexoId)}`;
  return descarga ? `${base}?descarga=1` : base;
}

export function obtenerEstadisticas(signal?: AbortSignal): Promise<Estadisticas> {
  if (!API_URL) return mockEstadisticas(signal);
  return request('/expedientes/estadisticas', { signal });
}

/**
 * Avisos procesales. La API aún no expone un endpoint de notificaciones,
 * así que con backend real se devuelve una lista vacía en lugar de inventar datos.
 */
export function obtenerNotificaciones(signal?: AbortSignal): Promise<Notificacion[]> {
  if (!API_URL) return mockNotificaciones(signal);
  return Promise.resolve([]);
}

/** Reporte analítico del periodo [desde, hasta] (fechas YYYY-MM-DD, inclusive). */
export function obtenerReporte(desde: string, hasta: string, signal?: AbortSignal): Promise<Reporte> {
  if (!API_URL) return mockReporte(desde, hasta, signal);
  return request(`/expedientes/reportes?${new URLSearchParams({ desde, hasta })}`, { signal });
}
