'use client';

import { crearStoreLocal } from './local-store';
import { CLAVE_SISTEMA } from './tema-script';
import type { TipoNotificacion } from './notificaciones';

// ───── Perfil ─────

export interface Perfil {
  nombre: string;
  correo: string;
  telefono: string;
  colegio: string;
  colegiatura: string;
  /** Imágenes reducidas en el navegador (data URL). */
  foto: string | null;
  firma: string | null;
}

export const COLEGIOS = [
  'Colegio de Abogados de Puno',
  'Colegio de Abogados de Lima',
  'Colegio de Abogados de Arequipa',
  'Colegio de Abogados del Cusco',
  'Colegio de Abogados de San Román - Juliaca',
];

const PERFIL_INICIAL: Perfil = {
  nombre: 'Juan Pérez',
  correo: 'juan.perez@ejemplo.pe',
  telefono: '',
  colegio: COLEGIOS[0],
  colegiatura: '3478',
  foto: null,
  firma: null,
};

const perfilStore = crearStoreLocal<Perfil>('expediente-digital:perfil', PERFIL_INICIAL);
export const usePerfil = perfilStore.usar;
export const guardarPerfil = perfilStore.escribir;

export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase() || '?';
}

// ───── Notificaciones ─────

export type Canal = 'app' | 'email' | 'sms';
export type PreferenciasNotificacion = Record<TipoNotificacion, Record<Canal, boolean>>;

const NOTIFICACIONES_INICIAL: PreferenciasNotificacion = {
  observacion: { app: true, email: true, sms: true },
  resolucion: { app: true, email: true, sms: false },
  audiencia: { app: true, email: true, sms: true },
};

const notificacionesStore = crearStoreLocal<PreferenciasNotificacion>('expediente-digital:pref-notificaciones', NOTIFICACIONES_INICIAL);
export const usePreferenciasNotificacion = notificacionesStore.usar;
export const guardarPreferenciasNotificacion = notificacionesStore.escribir;

// ───── Sistema ─────

export type Tema = 'claro' | 'oscuro' | 'sistema';
export type VistaInicio = '/' | '/mis-expedientes' | '/reportes';

export interface PreferenciasSistema {
  tema: Tema;
  inicio: VistaInicio;
}

const SISTEMA_INICIAL: PreferenciasSistema = { tema: 'claro', inicio: '/' };

const sistemaStore = crearStoreLocal<PreferenciasSistema>(CLAVE_SISTEMA, SISTEMA_INICIAL);
export const usePreferenciasSistema = sistemaStore.usar;
export const guardarPreferenciasSistema = sistemaStore.escribir;

/** Aplica el tema al <html>. "sistema" sigue a prefers-color-scheme. */
export function aplicarTema(tema: Tema) {
  const oscuro = tema === 'oscuro' || (tema === 'sistema' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = oscuro ? 'dark' : 'light';
}

/** Reduce una imagen a `max` px por lado y la devuelve como data URL (para guardarla en localStorage). */
export function reducirImagen(archivo: File, max = 256, tipo: 'image/jpeg' | 'image/png' = 'image/jpeg'): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!archivo.type.startsWith('image/')) return reject(new Error('El archivo debe ser una imagen (JPG o PNG).'));
    if (archivo.size > 5 * 1024 * 1024) return reject(new Error('La imagen supera los 5 MB.'));
    const img = new Image();
    const url = URL.createObjectURL(archivo);
    img.onload = () => {
      const escala = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(img.height * escala);
      const ctx = canvas.getContext('2d')!;
      if (tipo === 'image/jpeg') {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL(tipo, 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen.'));
    };
    img.src = url;
  });
}
