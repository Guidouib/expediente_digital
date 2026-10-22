import type { Readable } from 'node:stream';

export const DOCUMENT_STORAGE = Symbol('DOCUMENT_STORAGE');

/** Puerto de almacenamiento de binarios. Adaptadores: disco local hoy; S3/MinIO en producción. */
export interface DocumentStorage {
  /** Devuelve el contenido o null si la clave no existe. */
  abrir(storageKey: string): Promise<Readable | null>;
}
