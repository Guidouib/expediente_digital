'use client';

import { crearStoreLocal } from '@/lib/local-store';
import type { EstadoExpediente } from '@/lib/types';

export interface ExpedienteReciente {
  codigo: string;
  materia: string;
  estado: EstadoExpediente;
}

const MAXIMO = 5;
const SIN_RECIENTES: ExpedienteReciente[] = [];

const store = crearStoreLocal<ExpedienteReciente[]>('expediente-digital:recientes', SIN_RECIENTES);

/** Expedientes abiertos últimamente en este navegador, del más reciente al más antiguo. */
export const useRecientes = store.usar;

export function registrarReciente(r: ExpedienteReciente) {
  store.escribir((prev) => [r, ...prev.filter((p) => p.codigo !== r.codigo)].slice(0, MAXIMO));
}

export function limpiarRecientes() {
  store.escribir(SIN_RECIENTES);
}
