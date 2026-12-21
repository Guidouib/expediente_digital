import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const TZ = 'America/Lima';

export function formatFecha(iso: string, opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium' }): string {
  // Node y los navegadores usan espacios distintos (U+202F, U+00A0) antes de "a. m.";
  // se normalizan para que el HTML del servidor coincida con el del cliente al hidratar.
  // Una fecha sin hora (YYYY-MM-DD) es una fecha de calendario: JS la interpreta como medianoche UTC,
  // así que se formatea en UTC para no retroceder un día al mostrarla en hora de Lima (UTC−5).
  const timeZone = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? 'UTC' : TZ;
  return new Intl.DateTimeFormat('es-PE', { timeZone, ...opts }).format(new Date(iso)).replace(/[  ]/g, ' ');
}

export function formatFechaHora(iso: string): string {
  return formatFecha(iso, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function formatMesAnio(iso: string): string {
  return formatFecha(iso, { month: 'long', year: 'numeric' });
}

const DIA_MS = 86_400_000;

export function diasEntre(desde: string | Date, hasta: string | Date = new Date()): number {
  return Math.round((new Date(hasta).getTime() - new Date(desde).getTime()) / DIA_MS);
}

const rtf = new Intl.RelativeTimeFormat('es-PE', { numeric: 'auto' });

export function formatRelativo(iso: string, ahora: Date = new Date()): string {
  const dias = Math.round((new Date(iso).getTime() - ahora.getTime()) / DIA_MS);
  if (Math.abs(dias) < 1) return 'hoy';
  if (Math.abs(dias) < 31) return rtf.format(dias, 'day');
  if (Math.abs(dias) < 365) return rtf.format(Math.round(dias / 30), 'month');
  return rtf.format(Math.round(dias / 365), 'year');
}

export function formatMoneda(monto: number): string {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(monto);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

export function iniciales(nombre: string): string {
  // "Quispe Mamani, Juan Carlos" → "JQ"; "Constructora Lago S.A.C." → "CL"
  const [apellidos, nombres] = nombre.split(',').map((s) => s.trim());
  if (nombres) return `${nombres.charAt(0)}${apellidos.charAt(0)}`.toUpperCase();
  return apellidos
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join('')
    .toUpperCase();
}

// ───── Documentos de identidad ─────

const PESOS_RUC = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

export function esRucValido(ruc: string): boolean {
  if (!/^(10|15|16|17|20)\d{9}$/.test(ruc)) return false;
  const suma = PESOS_RUC.reduce((acc, peso, i) => acc + peso * Number(ruc[i]), 0);
  const resto = 11 - (suma % 11);
  return (resto === 10 ? 0 : resto === 11 ? 1 : resto) === Number(ruc[10]);
}

export type ValidacionDocumento =
  | { estado: 'vacio' }
  | { estado: 'incompleto'; mensaje: string }
  | { estado: 'invalido'; mensaje: string }
  | { estado: 'valido'; tipo: 'DNI' | 'RUC' };

export function validarDocumento(raw: string): ValidacionDocumento {
  const v = raw.trim();
  if (!v) return { estado: 'vacio' };
  if (!/^\d+$/.test(v)) return { estado: 'invalido', mensaje: 'Use solo dígitos' };
  if (v.length === 8) return { estado: 'valido', tipo: 'DNI' };
  if (v.length < 11) return { estado: 'incompleto', mensaje: v.length < 8 ? 'DNI: 8 dígitos' : 'RUC: 11 dígitos' };
  if (v.length > 11) return { estado: 'invalido', mensaje: 'Máximo 11 dígitos' };
  return esRucValido(v)
    ? { estado: 'valido', tipo: 'RUC' }
    : { estado: 'invalido', mensaje: 'El dígito verificador del RUC no coincide' };
}

/** Hash determinista (FNV-1a) para generar datos simulados estables. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function esperar(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Abortado', 'AbortError'));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('Abortado', 'AbortError'));
    });
  });
}
