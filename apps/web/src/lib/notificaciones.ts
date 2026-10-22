// Avisos procesales derivados de los expedientes: audiencias próximas, observaciones y resoluciones recientes.
import type { ExpedienteDetalle } from './types';

export type TipoNotificacion = 'audiencia' | 'observacion' | 'resolucion';

export interface Notificacion {
  id: string;
  tipo: TipoNotificacion;
  codigo: string;
  materia: string;
  titulo: string;
  fecha: string;
}

const DIA = 86_400_000;

/** Ventanas de relevancia: lo que un litigante necesita ver al abrir la mesa de consulta. */
export function derivarNotificaciones(expedientes: ExpedienteDetalle[], ahora = Date.now()): Notificacion[] {
  const out: Notificacion[] = [];
  for (const e of expedientes) {
    for (const a of e.actuaciones) {
      const t = new Date(a.fecha).getTime();
      const base = { id: a.id, codigo: e.codigo, materia: e.materia, titulo: a.titulo, fecha: a.fecha };
      if (a.tipo === 'AUDIENCIA' && t > ahora && t - ahora <= 30 * DIA) out.push({ ...base, tipo: 'audiencia' });
      else if (a.tipo === 'OBSERVACION' && t <= ahora && ahora - t <= 45 * DIA) out.push({ ...base, tipo: 'observacion' });
      else if ((a.tipo === 'RESOLUCION' || a.tipo === 'SENTENCIA') && t <= ahora && ahora - t <= 21 * DIA)
        out.push({ ...base, tipo: 'resolucion' });
    }
  }
  // Primero lo que vence antes; luego lo más reciente.
  return out.sort((a, b) => {
    const futA = new Date(a.fecha).getTime() > ahora;
    const futB = new Date(b.fecha).getTime() > ahora;
    if (futA !== futB) return futA ? -1 : 1;
    return futA ? a.fecha.localeCompare(b.fecha) : b.fecha.localeCompare(a.fecha);
  });
}
