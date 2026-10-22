// Motor de respuestas simulado. En producción, este módulo se reemplaza por una llamada al
// módulo IA del backend (POST /api/v1/expedientes/:codigo/ia), que invoca el LLM con el
// expediente como contexto y registra cada intercambio en la tabla historial_ia.
import { ESPECIALIDAD_LABEL, ESTADO_META, ETAPAS, ETAPA_INDEX, ROL_LABEL, TIPO_ACTUACION_META } from './constants';
import type { Actuacion, ExpedienteDetalle, TipoActuacion } from './types';
import { diasEntre, formatBytes, formatFecha, formatMoneda, formatRelativo } from './utils';

export type Intencion = 'resumen' | 'estado' | 'plazos' | 'partes' | 'libre';

const AVISO = '_Respuesta generada automáticamente. No sustituye la lectura de las resoluciones ni el asesoramiento de un abogado._';

export function detectarIntencion(texto: string): Intencion {
  const t = texto.toLowerCase();
  if (/resum|sintetiz|de qu[eé] trata/.test(t)) return 'resumen';
  if (/plazo|audiencia|pr[oó]xim|fecha|cu[aá]ndo/.test(t)) return 'plazos';
  if (/parte|qui[eé]n|demandad|demandante|abogad/.test(t)) return 'partes';
  if (/estado|etapa|c[oó]mo va|situaci[oó]n|avance/.test(t)) return 'estado';
  return 'libre';
}

const pasadas = (e: ExpedienteDetalle) => e.actuaciones.filter((a) => new Date(a.fecha).getTime() <= Date.now());
const futuras = (e: ExpedienteDetalle) => e.actuaciones.filter((a) => new Date(a.fecha).getTime() > Date.now());

export function responder(e: ExpedienteDetalle, intencion: Intencion): string {
  switch (intencion) {
    case 'resumen':
      return resumen(e);
    case 'estado':
      return estado(e);
    case 'plazos':
      return plazos(e);
    case 'partes':
      return partes(e);
    default:
      return [
        'Puedo ayudarle con este expediente de estas formas:',
        '',
        '- **Resumir** las actuaciones y los hitos del proceso',
        '- Explicar **en qué etapa** está y qué suele venir después',
        '- Listar **audiencias programadas** y movimientos recientes',
        '- Identificar a **las partes** y sus abogados',
        '- **Analizar un anexo** del expediente o un documento que usted adjunte',
      ].join('\n');
  }
}

function resumen(e: ExpedienteDetalle): string {
  const hitos = pasadas(e).filter((a) => a.esHito);
  const activa = e.partes.find((p) => ['DEMANDANTE', 'AGRAVIADO', 'MINISTERIO_PUBLICO'].includes(p.rol));
  const pasiva = e.partes.find((p) => ['DEMANDADO', 'IMPUTADO'].includes(p.rol));
  return [
    `**Resumen del expediente ${e.codigo}**`,
    '',
    `Proceso ${ESPECIALIDAD_LABEL[e.especialidad].toLowerCase()} sobre **${e.materia.toLowerCase()}**, iniciado el ${formatFecha(e.fechaInicio)} ante el ${e.organoJurisdiccional}.`,
    activa && pasiva ? `Parte activa: ${activa.nombreCompleto}. Parte pasiva: ${pasiva.nombreCompleto}.` : '',
    e.montoPretension ? `Monto de la pretensión: ${formatMoneda(e.montoPretension)}.` : '',
    '',
    '**Hitos del proceso**',
    ...hitos.map((a) => `- ${formatFecha(a.fecha)}: ${a.titulo}`),
    '',
    `**Situación actual:** ${ESTADO_META[e.estado].label.toLowerCase()}, en la etapa ${ETAPAS[ETAPA_INDEX[e.etapaActual]].label.toLowerCase()}. Hay ${pasadas(e).length} actuaciones registradas.`,
    '',
    AVISO,
  ]
    .filter((l, i, arr) => l !== '' || arr[i - 1] !== '')
    .join('\n');
}

function estado(e: ExpedienteDetalle): string {
  const idx = ETAPA_INDEX[e.etapaActual];
  const siguiente = ETAPAS[idx + 1];
  const ultima = pasadas(e).at(-1);
  const observacion = [...pasadas(e)].reverse().find((a) => a.tipo === 'OBSERVACION');
  const lineas = [
    `El expediente está **${ESTADO_META[e.estado].label.toLowerCase()}** y se encuentra en la etapa **${ETAPAS[idx].label.toLowerCase()}** (${ETAPAS[idx].descripcion.toLowerCase()}).`,
    '',
    ultima ? `Último movimiento: **${ultima.titulo}**, ${formatRelativo(ultima.fecha)}.` : '',
    `Han transcurrido ${diasEntre(e.fechaInicio)} días desde el inicio del proceso.`,
  ];
  if (e.estado === 'OBSERVADO' && observacion) {
    lineas.push('', `**Atención:** existe una observación pendiente. ${observacion.descripcion} Si no se subsana en el plazo indicado, el órgano jurisdiccional puede rechazar el acto observado.`);
  } else if (e.estado === 'CONCLUIDO' || e.estado === 'ARCHIVADO') {
    lineas.push('', `El proceso concluyó${e.fechaConclusion ? ` el ${formatFecha(e.fechaConclusion)}` : ''}.`);
  } else if (siguiente) {
    lineas.push('', `La siguiente etapa sería la **${siguiente.label.toLowerCase()}**: ${siguiente.descripcion.toLowerCase()}.`);
  }
  lineas.push('', AVISO);
  return lineas.join('\n');
}

function plazos(e: ExpedienteDetalle): string {
  const proximas = futuras(e);
  const recientes = pasadas(e).slice(-3).reverse();
  return [
    proximas.length > 0 ? '**Actuaciones programadas**' : 'No hay actuaciones programadas en este momento.',
    ...proximas.map((a) => `- ${formatFecha(a.fecha, { dateStyle: 'full', timeStyle: 'short' })}: ${a.titulo} (${formatRelativo(a.fecha)})`),
    '',
    '**Movimientos recientes**',
    ...recientes.map((a) => `- ${formatFecha(a.fecha)}: ${a.titulo}`),
    '',
    'Recuerde que los plazos procesales se cuentan en días hábiles desde el día siguiente de la notificación.',
    '',
    AVISO,
  ].join('\n');
}

function partes(e: ExpedienteDetalle): string {
  return [
    `**Partes procesales** (${e.partes.length})`,
    ...e.partes.map(
      (p) => `- **${ROL_LABEL[p.rol]}:** ${p.nombreCompleto} · ${p.tipoDocumento} ${p.numeroDocumento}${p.abogado ? ` · Defensa: ${p.abogado}` : ''}`,
    ),
    '',
    e.juez ? `Juez a cargo: ${e.juez}. Secretario: ${e.secretario ?? 'no registrado'}.` : '',
  ].join('\n');
}

const EFECTO_PROCESAL: Record<TipoActuacion, string> = {
  ESCRITO: 'Es un acto de parte. El juzgado debe proveerlo mediante un decreto o una resolución.',
  DECRETO: 'Es una resolución de mero trámite: impulsa el proceso pero no decide el fondo de la controversia.',
  RESOLUCION: 'Es una decisión del juzgado. Puede impugnarse dentro del plazo que fija la ley, contado desde su notificación.',
  AUDIENCIA: 'Es un acto oral. Lo ocurrido y lo decidido en ella constan en el acta correspondiente.',
  NOTIFICACION: 'Pone el acto en conocimiento de las partes. Los plazos empiezan a correr desde el día hábil siguiente.',
  SENTENCIA: 'Decide el fondo del proceso. Puede apelarse dentro del plazo legal que corresponde a la vía procedimental.',
  OBSERVACION: 'Exige subsanar un defecto en el plazo indicado. Si no se subsana, el acto observado puede ser rechazado.',
};

export function resumirActuacion(e: ExpedienteDetalle, a: Actuacion): string {
  const futura = new Date(a.fecha).getTime() > Date.now();
  const siguiente = e.actuaciones.find((x) => x.numero === a.numero + 1);
  const meta = TIPO_ACTUACION_META[a.tipo];

  return [
    `**Resumen de la actuación N.° ${String(a.numero).padStart(3, '0')}: ${a.titulo}**`,
    '',
    `- **Tipo:** ${meta.label} · etapa ${ETAPAS[ETAPA_INDEX[a.etapa]].label.toLowerCase()}`,
    `- **Fecha:** ${formatFecha(a.fecha, { dateStyle: 'long', timeStyle: 'short' })}${futura ? ` (programada, ${formatRelativo(a.fecha)})` : ''}`,
    a.folios ? `- **Extensión:** ${a.folios} folios` : '',
    `- **Contenido:** ${a.descripcion}`,
    '',
    '**Efecto procesal**',
    futura
      ? 'Aún no se ha realizado. Si usted es parte, asista con su documento de identidad y su abogado en la fecha indicada.'
      : EFECTO_PROCESAL[a.tipo],
    '',
    '**Qué siguió después**',
    siguiente
      ? `${new Date(siguiente.fecha).getTime() > Date.now() ? 'Está programada' : 'Se registró'} la actuación N.° ${String(siguiente.numero).padStart(3, '0')}: ${siguiente.titulo} (${formatFecha(siguiente.fecha)}).`
      : 'Es la última actuación registrada en el expediente.',
    '',
    AVISO,
  ]
    .filter((l, i, arr) => l !== '' || arr[i - 1] !== '')
    .join('\n');
}

export function analizarArchivo(e: ExpedienteDetalle, archivo: { nombre: string; tamano: number }): string {
  return [
    `**Documento recibido:** ${archivo.nombre} (${formatBytes(archivo.tamano)})`,
    '',
    'En esta demostración el contenido del archivo no se procesa. Con el servicio de IA conectado, JusticiaBot:',
    '',
    `- Extraería el texto (OCR si es un escaneo) y lo contrastaría con las ${e.actuaciones.length} actuaciones del expediente`,
    '- Identificaría el tipo de escrito, las pretensiones y los plazos que menciona',
    '- Señalaría inconsistencias con los datos de las partes registradas',
    '',
    AVISO,
  ].join('\n');
}
