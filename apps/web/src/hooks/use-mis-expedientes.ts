'use client';

import { crearStoreLocal } from '@/lib/local-store';

export type MiRol = 'activa' | 'pasiva';
export type Prioridad = 'alta' | 'media' | 'baja';

export interface MiExpediente {
  codigo: string;
  /** Parte que representa el usuario. */
  rol: MiRol;
  prioridad: Prioridad;
  nota: string;
  favorito: boolean;
  agregado: string;
}

/** Cartera inicial de demostración: el usuario puede quitarla o ampliarla. */
const CARTERA_DEMO: MiExpediente[] = [
  { codigo: '00221-2026-0-2101-JR-CI-01', rol: 'activa', prioridad: 'alta', nota: 'Preparar alegatos para la audiencia única.', favorito: true, agregado: '2026-02-09' },
  { codigo: '00189-2026-0-2101-JR-LA-01', rol: 'activa', prioridad: 'alta', nota: 'Subsanar el cálculo de la indemnización.', favorito: false, agregado: '2026-09-21' },
  { codigo: '00128-2026-0-2101-JR-FC-01', rol: 'activa', prioridad: 'media', nota: '', favorito: true, agregado: '2026-03-01' },
  { codigo: '00733-2025-0-2101-JR-LA-02', rol: 'pasiva', prioridad: 'baja', nota: 'Pagar arancel de apelación.', favorito: false, agregado: '2025-05-14' },
  { codigo: '00045-2026-0-2101-SP-CI-01', rol: 'pasiva', prioridad: 'media', nota: '', favorito: false, agregado: '2026-08-04' },
];

const store = crearStoreLocal<MiExpediente[]>('expediente-digital:mis-expedientes', CARTERA_DEMO);

export const useMisExpedientes = store.usar;

export function agregarMiExpediente(codigo: string, rol: MiRol) {
  store.escribir((prev) =>
    prev.some((m) => m.codigo === codigo)
      ? prev
      : [{ codigo, rol, prioridad: 'media', nota: '', favorito: false, agregado: new Date().toISOString().slice(0, 10) }, ...prev],
  );
}

export function quitarMiExpediente(codigo: string) {
  store.escribir((prev) => prev.filter((m) => m.codigo !== codigo));
}

export function actualizarMiExpediente(codigo: string, cambios: Partial<Omit<MiExpediente, 'codigo'>>) {
  store.escribir((prev) => prev.map((m) => (m.codigo === codigo ? { ...m, ...cambios } : m)));
}
