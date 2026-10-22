// Genera, en el servidor, el PDF de demostración de una actuación procesal.
// Los datos son ficticios y cada página lleva la marca "sin valor legal".
import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib';
import { segmentarCodigo } from '../codigo';
import { ESPECIALIDAD_LABEL, ROL_LABEL, ROLES_ACTIVOS, ROLES_PASIVOS } from '../constants';
import type { Actuacion, ExpedienteDetalle, ParteProcesal } from '../types';

const A4 = { ancho: 595.28, alto: 841.89 };
const MARGEN = { x: 64, arriba: 64, abajo: 72 };
const TINTA = rgb(0.055, 0.165, 0.341);
const GRIS = rgb(0.4, 0.45, 0.52);
const NEGRO = rgb(0.1, 0.12, 0.16);

const TZ = 'America/Lima';
const fechaLarga = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', { timeZone: TZ, day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
const hora = (iso: string) =>
  new Intl.DateTimeFormat('es-PE', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));

/** Las fuentes estándar de PDF solo codifican WinAnsi: se normalizan comillas y se descarta lo demás. */
function limpiar(texto: string): string {
  return texto
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF–—•…]/g, '');
}

interface Fuentes {
  normal: PDFFont;
  negrita: PDFFont;
  cursiva: PDFFont;
}

interface OpcionesTexto {
  fuente?: keyof Fuentes;
  tamano?: number;
  color?: ReturnType<typeof rgb>;
  alineacion?: 'izquierda' | 'centro' | 'justificado';
  sangria?: number;
  espacioDespues?: number;
}

/** Lienzo con cursor vertical, ajuste de línea y salto de página automático. */
class Lienzo {
  private pagina!: PDFPage;
  private y = 0;
  readonly paginas: PDFPage[] = [];

  constructor(
    private readonly doc: PDFDocument,
    private readonly f: Fuentes,
  ) {
    this.nuevaPagina();
  }

  private get anchoUtil(): number {
    return A4.ancho - MARGEN.x * 2;
  }

  nuevaPagina(): void {
    this.pagina = this.doc.addPage([A4.ancho, A4.alto]);
    this.paginas.push(this.pagina);
    this.y = A4.alto - MARGEN.arriba;
  }

  private asegurar(alto: number): void {
    if (this.y - alto < MARGEN.abajo) this.nuevaPagina();
  }

  espacio(puntos: number): void {
    this.y -= puntos;
  }

  regla(grosor = 0.8, color = TINTA): void {
    this.asegurar(8);
    this.pagina.drawLine({
      start: { x: MARGEN.x, y: this.y },
      end: { x: A4.ancho - MARGEN.x, y: this.y },
      thickness: grosor,
      color,
    });
    this.y -= 10;
  }

  texto(contenido: string, o: OpcionesTexto = {}): void {
    const fuente = this.f[o.fuente ?? 'normal'];
    const tamano = o.tamano ?? 10.5;
    const interlinea = tamano * 1.45;
    const sangria = o.sangria ?? 0;

    for (const parrafo of limpiar(contenido).split('\n')) {
      const lineas = this.ajustar(parrafo, fuente, tamano, this.anchoUtil - sangria);
      lineas.forEach((linea, i) => {
        this.asegurar(interlinea);
        const ancho = fuente.widthOfTextAtSize(linea, tamano);
        let x = MARGEN.x + sangria;
        if (o.alineacion === 'centro') x = (A4.ancho - ancho) / 2;
        const ultima = i === lineas.length - 1;
        if (o.alineacion === 'justificado' && !ultima && linea.includes(' ')) {
          this.lineaJustificada(linea, x, fuente, tamano, this.anchoUtil - sangria, o.color ?? NEGRO);
        } else {
          this.pagina.drawText(linea, { x, y: this.y - tamano, size: tamano, font: fuente, color: o.color ?? NEGRO });
        }
        this.y -= interlinea;
      });
    }
    this.y -= o.espacioDespues ?? 6;
  }

  /** Par etiqueta: valor en una sola línea (cabecera del documento). */
  campo(etiqueta: string, valor: string, tamano = 9.5): void {
    this.asegurar(tamano * 1.6);
    const e = limpiar(`${etiqueta}:`);
    this.pagina.drawText(e, { x: MARGEN.x, y: this.y - tamano, size: tamano, font: this.f.negrita, color: GRIS });
    const x = MARGEN.x + 118;
    const lineas = this.ajustar(limpiar(valor), this.f.normal, tamano, this.anchoUtil - 118);
    lineas.forEach((l, i) => {
      if (i > 0) this.asegurar(tamano * 1.4);
      this.pagina.drawText(l, { x, y: this.y - tamano, size: tamano, font: this.f.normal, color: NEGRO });
      this.y -= tamano * 1.4;
    });
    this.y -= 2;
  }

  firma(nombre: string, cargo: string): void {
    this.asegurar(70);
    this.y -= 34;
    const ancho = 200;
    const x = (A4.ancho - ancho) / 2;
    this.pagina.drawLine({ start: { x, y: this.y }, end: { x: x + ancho, y: this.y }, thickness: 0.6, color: NEGRO });
    this.y -= 4;
    this.texto(nombre, { fuente: 'negrita', tamano: 9.5, alineacion: 'centro', espacioDespues: 0 });
    this.texto(cargo, { tamano: 8.5, alineacion: 'centro', color: GRIS, espacioDespues: 8 });
  }

  private ajustar(texto: string, fuente: PDFFont, tamano: number, ancho: number): string[] {
    if (!texto.trim()) return [''];
    const lineas: string[] = [];
    let actual = '';
    for (const palabra of texto.split(/\s+/)) {
      const candidata = actual ? `${actual} ${palabra}` : palabra;
      if (fuente.widthOfTextAtSize(candidata, tamano) <= ancho || !actual) actual = candidata;
      else {
        lineas.push(actual);
        actual = palabra;
      }
    }
    if (actual) lineas.push(actual);
    return lineas;
  }

  private lineaJustificada(linea: string, x: number, fuente: PDFFont, tamano: number, ancho: number, color: ReturnType<typeof rgb>): void {
    const palabras = linea.split(' ');
    const anchoPalabras = palabras.reduce((acc, p) => acc + fuente.widthOfTextAtSize(p, tamano), 0);
    const hueco = (ancho - anchoPalabras) / (palabras.length - 1);
    let cursor = x;
    for (const p of palabras) {
      this.pagina.drawText(p, { x: cursor, y: this.y - tamano, size: tamano, font: fuente, color });
      cursor += fuente.widthOfTextAtSize(p, tamano) + hueco;
    }
  }
}

// ───────────────────────── Contenido por tipo de actuación ─────────────────────────

const TITULO_DOCUMENTO: Record<Actuacion['tipo'], string> = {
  ESCRITO: 'ESCRITO',
  DECRETO: 'DECRETO',
  RESOLUCION: 'RESOLUCIÓN',
  AUDIENCIA: 'ACTA DE AUDIENCIA',
  NOTIFICACION: 'CÉDULA DE NOTIFICACIÓN',
  SENTENCIA: 'SENTENCIA',
  OBSERVACION: 'RESOLUCIÓN',
};

/** "Resolución N° 01: admite la demanda" → "ADMITE LA DEMANDA" */
function parteResolutiva(titulo: string): string {
  const i = titulo.indexOf(':');
  return (i >= 0 ? titulo.slice(i + 1) : titulo).trim().toUpperCase();
}

function autorDelEscrito(e: ExpedienteDetalle, a: Actuacion): ParteProcesal | undefined {
  const dePasiva = /contestaci|apelaci|excepci/i.test(a.titulo);
  const roles = dePasiva ? ROLES_PASIVOS : ROLES_ACTIVOS;
  return e.partes.find((p) => roles.includes(p.rol)) ?? e.partes[0];
}

function caratula(e: ExpedienteDetalle): string {
  const activa = e.partes.find((p) => ROLES_ACTIVOS.includes(p.rol));
  const pasiva = e.partes.find((p) => ROLES_PASIVOS.includes(p.rol));
  return [activa?.nombreCompleto, pasiva?.nombreCompleto].filter(Boolean).join(' contra ');
}

function cuerpo(l: Lienzo, e: ExpedienteDetalle, a: Actuacion, ciudad: string): void {
  const just = { alineacion: 'justificado' as const };

  switch (a.tipo) {
    case 'ESCRITO': {
      const autor = autorDelEscrito(e, a);
      l.texto(`SUMILLA: ${a.titulo}`, { fuente: 'negrita', espacioDespues: 12 });
      l.texto(`SEÑOR JUEZ DEL ${e.organoJurisdiccional.toUpperCase()}:`, { fuente: 'negrita', espacioDespues: 10 });
      l.texto(
        `${autor?.nombreCompleto ?? 'La parte recurrente'}, identificado(a) con ${autor?.tipoDocumento ?? 'DNI'} N.° ${autor?.numeroDocumento ?? '—'}, ` +
          `en calidad de ${autor ? ROL_LABEL[autor.rol].toLowerCase() : 'parte'} en el proceso sobre ${e.materia.toLowerCase()}, ` +
          `${autor?.domicilioProcesal ? `con domicilio procesal en ${autor.domicilioProcesal}, ` : ''}ante usted respetuosamente digo:`,
        just,
      );
      l.texto(a.descripcion, { ...just, sangria: 18 });
      l.texto('Por lo expuesto, solicito a usted acceder a lo peticionado conforme a ley.', just);
      l.texto('POR TANTO:', { fuente: 'negrita', espacioDespues: 2 });
      l.texto('A usted, señor Juez, pido proveer conforme a lo solicitado.', just);
      l.texto(`${ciudad}, ${fechaLarga(a.fecha)}.`, { espacioDespues: 4 });
      l.firma(autor?.abogado ?? autor?.nombreCompleto ?? 'Firma de la parte', autor?.abogado ? 'Abogado(a) patrocinante' : 'Parte procesal');
      break;
    }

    case 'NOTIFICACION': {
      l.texto('DESTINATARIOS:', { fuente: 'negrita', espacioDespues: 2 });
      for (const p of e.partes) {
        l.texto(`• ${p.nombreCompleto} (${ROL_LABEL[p.rol]})${p.casillaElectronica ? ` · Casilla electrónica N.° ${p.casillaElectronica}` : ''}`, {
          sangria: 12,
          espacioDespues: 1,
        });
      }
      l.espacio(8);
      l.texto(`ACTO QUE SE NOTIFICA: ${a.titulo}`, { fuente: 'negrita' });
      l.texto(a.descripcion, just);
      l.texto(
        'Se pone en conocimiento de las partes el contenido del acto procesal indicado. Los plazos correspondientes se computan a partir del día hábil siguiente de recibida la presente notificación.',
        just,
      );
      l.texto(`Fecha y hora de la diligencia: ${fechaLarga(a.fecha)}, ${hora(a.fecha)} horas.`, { espacioDespues: 4 });
      l.firma(e.secretario ?? 'Secretario(a) judicial', 'Especialista legal');
      break;
    }

    case 'AUDIENCIA': {
      l.texto(
        `En la ciudad de ${ciudad}, siendo las ${hora(a.fecha)} horas del día ${fechaLarga(a.fecha)}, en la sala de audiencias del ` +
          `${e.organoJurisdiccional}, bajo la dirección de ${e.juez ?? 'el señor Juez'}, se da inicio a la ${a.titulo.toLowerCase()} ` +
          `en el expediente seguido por ${caratula(e)}, sobre ${e.materia.toLowerCase()}.`,
        just,
      );
      l.texto('ACREDITACIÓN DE LAS PARTES:', { fuente: 'negrita', espacioDespues: 2 });
      for (const p of e.partes) {
        l.texto(`• ${ROL_LABEL[p.rol]}: ${p.nombreCompleto}${p.abogado ? `, asistido(a) por ${p.abogado}` : ''}.`, { sangria: 12, espacioDespues: 1 });
      }
      l.espacio(8);
      l.texto('DESARROLLO DE LA AUDIENCIA:', { fuente: 'negrita', espacioDespues: 2 });
      l.texto(a.descripcion, just);
      l.texto('Con lo que concluyó la audiencia, firmando los intervinientes en señal de conformidad, de lo que doy fe.', just);
      l.firma(e.juez ?? 'Juez', 'Juez(a)');
      l.firma(e.secretario ?? 'Secretario(a) judicial', 'Especialista legal');
      break;
    }

    case 'SENTENCIA': {
      l.texto(`${ciudad}, ${fechaLarga(a.fecha)}.`, { espacioDespues: 10 });
      l.texto('VISTOS:', { fuente: 'negrita', espacioDespues: 2 });
      l.texto(`El proceso seguido por ${caratula(e)}, sobre ${e.materia.toLowerCase()}. ${e.sumilla ?? ''}`, just);
      l.texto('CONSIDERANDO:', { fuente: 'negrita', espacioDespues: 2 });
      l.texto(
        'PRIMERO.- Que, toda persona tiene derecho a la tutela jurisdiccional efectiva para el ejercicio o defensa de sus derechos, con sujeción a un debido proceso.',
        just,
      );
      l.texto(`SEGUNDO.- Que, valorados en forma conjunta los medios probatorios admitidos y actuados, se concluye lo siguiente: ${a.descripcion}`, just);
      l.texto('FALLO:', { fuente: 'negrita', espacioDespues: 2 });
      l.texto(`${parteResolutiva(a.titulo)}. ${a.descripcion} Notifíquese.`, { ...just, fuente: 'negrita' });
      l.firma(e.juez ?? 'Juez', 'Juez(a)');
      break;
    }

    default: {
      // RESOLUCION, DECRETO y OBSERVACION comparten la estructura de una resolución judicial.
      l.texto(`${ciudad}, ${fechaLarga(a.fecha)}.`, { espacioDespues: 10 });
      if (a.tipo !== 'DECRETO') {
        l.texto('AUTOS Y VISTOS; y CONSIDERANDO:', { fuente: 'negrita', espacioDespues: 2 });
        l.texto(`PRIMERO.- Que, de la revisión de los actuados se advierte lo siguiente: ${a.descripcion}`, just);
        l.texto(
          'SEGUNDO.- Que, corresponde al órgano jurisdiccional dirigir el proceso y garantizar el derecho de defensa y el debido proceso de las partes.',
          just,
        );
        l.texto('Por estos fundamentos, SE RESUELVE:', { fuente: 'negrita', espacioDespues: 2 });
        l.texto(`${parteResolutiva(a.titulo)}. Notifíquese.`, { ...just, fuente: 'negrita' });
      } else {
        l.texto(`Dado cuenta: ${a.descripcion} Notifíquese.`, just);
      }
      l.firma(e.juez ?? 'Juez', 'Juez(a)');
      l.firma(e.secretario ?? 'Secretario(a) judicial', 'Especialista legal');
    }
  }
}

// ───────────────────────── API pública ─────────────────────────

export async function generarDocumentoPdf(e: ExpedienteDetalle, a: Actuacion): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fuentes: Fuentes = {
    normal: await doc.embedFont(StandardFonts.TimesRoman),
    negrita: await doc.embedFont(StandardFonts.TimesRomanBold),
    cursiva: await doc.embedFont(StandardFonts.TimesRomanItalic),
  };
  const ciudad = segmentarCodigo(e.codigo).find((s) => s.clave === 'distrito')?.significado ?? 'Puno';

  doc.setTitle(`${e.codigo} · Actuación ${a.numero} · ${a.titulo}`);
  doc.setSubject('Documento de demostración sin valor legal');
  doc.setProducer('Expediente Digital');
  doc.setCreationDate(new Date(a.fecha));

  const l = new Lienzo(doc, fuentes);

  // Encabezado
  l.texto(e.organoJurisdiccional.toUpperCase(), { fuente: 'negrita', tamano: 12, alineacion: 'centro', color: TINTA, espacioDespues: 0 });
  l.texto(`Distrito Judicial de ${ciudad} · Especialidad ${ESPECIALIDAD_LABEL[e.especialidad]}`, {
    tamano: 9,
    alineacion: 'centro',
    color: GRIS,
    espacioDespues: 8,
  });
  l.regla(1.2);
  l.campo('Expediente', e.codigo);
  l.campo('Materia', e.materia);
  if (e.juez) l.campo('Juez', e.juez);
  if (e.secretario) l.campo('Especialista', e.secretario);
  l.campo('Actuación', `N.° ${String(a.numero).padStart(3, '0')}${a.folios ? ` · ${a.folios} folios` : ''}`);
  l.espacio(2);
  l.regla(0.5, GRIS);
  l.espacio(6);

  const encabezado = a.tipo === 'RESOLUCION' || a.tipo === 'OBSERVACION' ? a.titulo.split(':')[0].toUpperCase() : TITULO_DOCUMENTO[a.tipo];
  l.texto(encabezado, { fuente: 'negrita', tamano: 13, alineacion: 'centro', color: TINTA, espacioDespues: 14 });

  cuerpo(l, e, a, ciudad);

  // Marca de agua y pie en todas las páginas
  const total = l.paginas.length;
  l.paginas.forEach((pagina, i) => {
    pagina.drawText('DOCUMENTO DE DEMOSTRACIÓN · SIN VALOR LEGAL', {
      x: 70,
      y: 150,
      size: 25,
      font: fuentes.negrita,
      color: rgb(0.86, 0.13, 0.13),
      opacity: 0.08,
      rotate: degrees(45),
    });
    pagina.drawLine({ start: { x: MARGEN.x, y: 50 }, end: { x: A4.ancho - MARGEN.x, y: 50 }, thickness: 0.4, color: GRIS });
    pagina.drawText(limpiar(`${e.codigo} · Generado por Expediente Digital con datos ficticios`), {
      x: MARGEN.x,
      y: 38,
      size: 7.5,
      font: fuentes.cursiva,
      color: GRIS,
    });
    const pie = `Página ${i + 1} de ${total}`;
    pagina.drawText(pie, {
      x: A4.ancho - MARGEN.x - fuentes.normal.widthOfTextAtSize(pie, 7.5),
      y: 38,
      size: 7.5,
      font: fuentes.normal,
      color: GRIS,
    });
  });

  return doc.save();
}
