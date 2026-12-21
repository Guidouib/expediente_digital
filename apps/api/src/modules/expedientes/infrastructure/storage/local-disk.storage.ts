import { Injectable } from '@nestjs/common';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import type { Readable } from 'node:stream';
import type { DocumentStorage } from '../../application/ports/document-storage.port';

/** Adaptador de desarrollo: lee los anexos desde ANEXOS_DIR (por defecto ./storage/anexos). */
@Injectable()
export class LocalDiskStorage implements DocumentStorage {
  private readonly raiz = resolve(process.env.ANEXOS_DIR ?? 'storage/anexos');

  async abrir(storageKey: string): Promise<Readable | null> {
    const ruta = resolve(this.raiz, storageKey);
    // Evita salir del directorio raíz con claves como "../../etc/passwd".
    if (!ruta.startsWith(this.raiz + sep)) return null;
    try {
      const info = await stat(ruta);
      return info.isFile() ? createReadStream(ruta) : null;
    } catch {
      return null;
    }
  }
}
