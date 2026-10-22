// Interoperabilidad SIMULADA. En producción, el backend expone un adaptador (Anti-Corruption
// Layer) hacia los servicios de identidad y de contribuyentes; el frontend nunca los llama directamente.
import type { ParteProcesal } from './types';
import { esperar, hashString } from './utils';

export const PASOS_CONSULTA = [
  'Autenticando en la plataforma de interoperabilidad',
  'Consultando el servicio de origen',
  'Verificando la integridad de la respuesta',
] as const;

export interface FichaPersona {
  tipo: 'PERSONA';
  dni: string;
  digitoVerificacion: number;
  apellidos: string;
  nombres: string;
  fechaNacimiento: string;
  sexo: 'Femenino' | 'Masculino';
  estadoCivil: string;
  ubigeo: string;
  direccion: string;
  fechaEmision: string;
  fechaCaducidad: string;
  restricciones: string;
}

export interface FichaEmpresa {
  tipo: 'EMPRESA';
  ruc: string;
  razonSocial: string;
  tipoContribuyente: string;
  estado: 'ACTIVO' | 'SUSPENDIDO';
  condicion: 'HABIDO' | 'NO HABIDO';
  domicilioFiscal: string;
  actividad: string;
  inicioActividades: string;
}

export type Ficha = FichaPersona | FichaEmpresa;

const DISTRITOS = ['Puno / Puno / Puno', 'Puno / San Román / Juliaca', 'Puno / Chucuito / Juli', 'Puno / El Collao / Ilave'];
const CALLES = ['Jr. Lima', 'Av. Simón Bolívar', 'Jr. Moquegua', 'Av. Circunvalación', 'Jr. Arequipa', 'Av. Floral'];
const ESTADOS_CIVILES = ['Soltero(a)', 'Casado(a)', 'Conviviente', 'Divorciado(a)'];
const ACTIVIDADES = ['Intermediación monetaria', 'Construcción de edificios', 'Captación y distribución de agua', 'Comercio al por mayor', 'Actividades jurídicas'];

function fecha(h: number, desde: number, rango: number): string {
  const anio = desde + (h % rango);
  const mes = 1 + ((h >> 4) % 12);
  const dia = 1 + ((h >> 8) % 28);
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function fichaDe(parte: ParteProcesal): Ficha {
  const h = hashString(parte.numeroDocumento);
  if (parte.tipoDocumento === 'RUC') {
    return {
      tipo: 'EMPRESA',
      ruc: parte.numeroDocumento,
      razonSocial: parte.nombreCompleto.toUpperCase(),
      tipoContribuyente: parte.numeroDocumento.startsWith('10') ? 'Persona natural con negocio' : 'Sociedad anónima',
      estado: 'ACTIVO',
      condicion: h % 9 === 0 ? 'NO HABIDO' : 'HABIDO',
      domicilioFiscal: `${CALLES[h % CALLES.length]} ${100 + (h % 900)}, ${DISTRITOS[(h >> 3) % DISTRITOS.length].split(' / ').at(-1)}`,
      actividad: ACTIVIDADES[(h >> 5) % ACTIVIDADES.length],
      inicioActividades: fecha(h, 1995, 25),
    };
  }
  const [apellidos = parte.nombreCompleto, nombres = ''] = parte.nombreCompleto.split(',').map((s) => s.trim());
  const emision = fecha(h, 2019, 6);
  return {
    tipo: 'PERSONA',
    dni: parte.numeroDocumento,
    digitoVerificacion: h % 10,
    apellidos: apellidos.toUpperCase(),
    nombres: nombres.toUpperCase(),
    fechaNacimiento: fecha(h >> 2, 1965, 35),
    sexo: h % 2 === 0 ? 'Femenino' : 'Masculino',
    estadoCivil: ESTADOS_CIVILES[(h >> 6) % ESTADOS_CIVILES.length],
    ubigeo: DISTRITOS[(h >> 3) % DISTRITOS.length],
    direccion: `${CALLES[h % CALLES.length]} ${100 + (h % 900)}`,
    fechaEmision: emision,
    fechaCaducidad: `${Number(emision.slice(0, 4)) + 8}${emision.slice(4)}`,
    restricciones: 'Ninguna',
  };
}

export async function consultarFicha(
  parte: ParteProcesal,
  onPaso: (indice: number) => void,
  signal?: AbortSignal,
): Promise<Ficha> {
  for (let i = 0; i < PASOS_CONSULTA.length; i++) {
    onPaso(i);
    await esperar(450 + Math.random() * 350, signal);
  }
  return fichaDe(parte);
}
