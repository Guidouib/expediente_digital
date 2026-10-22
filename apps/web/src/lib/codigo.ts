// Anatomía del número único de expediente: 00221-2026-0-2101-JR-CI-01

export interface SegmentoCodigo {
  clave: string;
  rotulo: string;
  plantilla: string;
  valor: string;
  completo: boolean;
  significado?: string;
}

const DEFINICION = [
  { clave: 'correlativo', rotulo: 'Correlativo', plantilla: '00000', patron: /^\d{5}$/ },
  { clave: 'anio', rotulo: 'Año', plantilla: 'AAAA', patron: /^\d{4}$/ },
  { clave: 'incidente', rotulo: 'Incid.', plantilla: '0', patron: /^\d{1,2}$/ },
  { clave: 'distrito', rotulo: 'Distrito', plantilla: '0000', patron: /^\d{4}$/ },
  { clave: 'organo', rotulo: 'Órgano', plantilla: 'XX', patron: /^[A-Z]{2}$/ },
  { clave: 'especialidad', rotulo: 'Espec.', plantilla: 'XX', patron: /^[A-Z]{2}$/ },
  { clave: 'juzgado', rotulo: 'Juzg.', plantilla: '00', patron: /^\d{2}$/ },
] as const;

const DISTRITOS: Record<string, string> = { '2101': 'Puno', '2111': 'San Román', '0401': 'Arequipa', '1801': 'Lima' };
const ORGANOS: Record<string, string> = { JR: 'Especializado', JP: 'Paz letrado', JM: 'Mixto', SP: 'Sala superior' };
const ESPECIALIDADES: Record<string, string> = {
  CI: 'Civil',
  PE: 'Penal',
  LA: 'Laboral',
  FC: 'Familia',
  CO: 'Constitucional',
  CA: 'Contencioso adm.',
};

const PATRON_COMPLETO = /^\d{5}-\d{4}-\d{1,2}-\d{4}-[A-Z]{2}-[A-Z]{2}-\d{2}$/;

export function normalizarCodigo(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function esCodigoCompleto(raw: string): boolean {
  return PATRON_COMPLETO.test(normalizarCodigo(raw));
}

/** Heurística del buscador: ¿el usuario está escribiendo un código o texto libre? */
export function pareceCodigo(raw: string): boolean {
  const v = normalizarCodigo(raw);
  return /^\d{3,5}(-[\dA-Z-]*)?$/.test(v);
}

export function segmentarCodigo(raw: string): SegmentoCodigo[] {
  const partes = normalizarCodigo(raw).split('-');
  return DEFINICION.map((def, i) => {
    const valor = partes[i] ?? '';
    const completo = def.patron.test(valor);
    let significado: string | undefined;
    if (completo) {
      if (def.clave === 'distrito') significado = DISTRITOS[valor];
      if (def.clave === 'organo') significado = ORGANOS[valor];
      if (def.clave === 'especialidad') significado = ESPECIALIDADES[valor];
      if (def.clave === 'incidente') significado = valor === '0' ? 'Principal' : `Cuaderno ${valor}`;
    }
    return { clave: def.clave, rotulo: def.rotulo, plantilla: def.plantilla, valor, completo, significado };
  });
}
