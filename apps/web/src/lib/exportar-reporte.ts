'use client';

import { ESPECIALIDAD_LABEL, ESTADO_META, ESTADOS } from './constants';
import type { ConteoReporte, Reporte } from './types';

export type Agrupacion = 'organo' | 'especialidad';

function descargar(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const nombreArchivo = (r: Reporte, ext: string) => `reporte-expedientes_${r.desde}_${r.hasta}.${ext}`;

// ───────────────────────── Excel (CSV) ─────────────────────────

/** CSV con BOM UTF-8: Excel lo abre directamente con tildes y eñes correctas. */
export function descargarCsv(r: Reporte) {
  const celda = (v: string | number | null) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const filas: (string | number | null)[][] = [
    ['Reporte de expedientes'],
    ['Periodo', r.desde, r.hasta],
    [],
    ['Indicador', 'Valor'],
    ['Expedientes ingresados', r.total],
    ['Concluidos en el periodo', r.resolucion.concluidos],
    ['Tiempo promedio de solución (días)', r.resolucion.promedioDias],
    ['Tiempo mínimo (días)', r.resolucion.minimoDias],
    ['Tiempo máximo (días)', r.resolucion.maximoDias],
    [],
    ['Estado', 'Expedientes'],
    ...ESTADOS.map((e) => [ESTADO_META[e].label, r.porEstado[e]]),
    [],
    ['Juzgado', 'Total', ...ESTADOS.map((e) => ESTADO_META[e].label)],
    ...r.porOrgano.map((f) => [f.nombre, f.total, ...ESTADOS.map((e) => f.porEstado[e])]),
    [],
    ['Especialidad', 'Total', ...ESTADOS.map((e) => ESTADO_META[e].label)],
    ...r.porEspecialidad.map((f) => [ESPECIALIDAD_LABEL[f.nombre], f.total, ...ESTADOS.map((e) => f.porEstado[e])]),
    [],
    ['Mes', 'Ingresos'],
    ...r.ingresosPorMes.map((m) => [m.mes, m.total]),
  ];
  const csv = '﻿' + filas.map((f) => f.map(celda).join(',')).join('\r\n');
  descargar(new Blob([csv], { type: 'text/csv;charset=utf-8' }), nombreArchivo(r, 'csv'));
}

// ───────────────────────── PDF ─────────────────────────

const COLOR: Record<string, [number, number, number]> = {
  EN_TRAMITE: [0.063, 0.725, 0.506],
  OBSERVADO: [0.961, 0.62, 0.043],
  CONCLUIDO: [0.231, 0.51, 0.965],
  ARCHIVADO: [0.957, 0.247, 0.369],
};

/** Genera el PDF en el navegador; pdf-lib se carga solo al exportar. */
export async function descargarPdf(r: Reporte, agrupacion: Agrupacion) {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  doc.setTitle(`Reporte de expedientes ${r.desde} a ${r.hasta}`);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const negrita = await doc.embedFont(StandardFonts.HelveticaBold);

  const A4: [number, number] = [595.28, 841.89];
  const M = 48;
  let page = doc.addPage(A4);
  let y = A4[1];
  const ancho = A4[0] - M * 2;
  const verde = rgb(0.016, 0.471, 0.341);
  const tinta = rgb(0.059, 0.09, 0.165);
  const gris = rgb(0.392, 0.455, 0.545);
  const linea = rgb(0.886, 0.91, 0.941);

  // Cabecera
  page.drawRectangle({ x: 0, y: A4[1] - 96, width: A4[0], height: 96, color: rgb(0.024, 0.173, 0.149) });
  page.drawText('REPORTE DE EXPEDIENTES', { x: M, y: A4[1] - 44, size: 9, font: negrita, color: rgb(0.431, 0.906, 0.718) });
  page.drawText('Panel analítico · Expediente Digital', { x: M, y: A4[1] - 66, size: 18, font: negrita, color: rgb(1, 1, 1) });
  page.drawText(`Periodo: ${r.desde} al ${r.hasta}   ·   Generado: ${new Date().toLocaleString('es-PE')}`.replace(/[  ]/g, ' '), {
    x: M,
    y: A4[1] - 84,
    size: 9,
    font: regular,
    color: rgb(0.82, 0.98, 0.9),
  });
  y = A4[1] - 126;

  const nuevaPaginaSi = (alto: number) => {
    if (y - alto < M) {
      page = doc.addPage(A4);
      y = A4[1] - M;
    }
  };

  const titulo = (t: string) => {
    nuevaPaginaSi(40);
    page.drawText(t, { x: M, y, size: 12, font: negrita, color: tinta });
    y -= 8;
    page.drawLine({ start: { x: M, y }, end: { x: M + ancho, y }, thickness: 1, color: verde });
    y -= 18;
  };

  // KPIs
  const kpis: [string, string][] = [
    ['Ingresados', String(r.total)],
    ['Concluidos', String(r.resolucion.concluidos)],
    ['Promedio de solución', r.resolucion.promedioDias != null ? `${r.resolucion.promedioDias} días` : 'Sin datos'],
    ['Observados', `${r.porEstado.OBSERVADO} (${r.total ? Math.round((r.porEstado.OBSERVADO / r.total) * 100) : 0}%)`],
  ];
  const kw = (ancho - 3 * 10) / 4;
  kpis.forEach(([label, valor], i) => {
    const x = M + i * (kw + 10);
    page.drawRectangle({ x, y: y - 52, width: kw, height: 56, color: rgb(0.973, 0.98, 0.988), borderColor: linea, borderWidth: 1 });
    page.drawText(label, { x: x + 10, y: y - 14, size: 8, font: regular, color: gris });
    page.drawText(valor, { x: x + 10, y: y - 38, size: 16, font: negrita, color: verde });
  });
  y -= 76;

  // Estados con barras
  titulo('Distribución por estado');
  const maxEstado = Math.max(1, ...ESTADOS.map((e) => r.porEstado[e]));
  for (const e of ESTADOS) {
    const v = r.porEstado[e];
    const [cr, cg, cb] = COLOR[e];
    page.drawText(ESTADO_META[e].label, { x: M, y, size: 10, font: regular, color: tinta });
    page.drawRectangle({ x: M + 110, y: y - 2, width: ((ancho - 170) * v) / maxEstado || 1, height: 11, color: rgb(cr, cg, cb) });
    page.drawText(`${v} · ${r.total ? Math.round((v / r.total) * 100) : 0}%`, { x: M + ancho - 50, y, size: 10, font: negrita, color: tinta });
    y -= 20;
  }
  y -= 10;

  // Tablas
  const tabla = (encabezado: string, filas: ConteoReporte[]) => {
    titulo(encabezado);
    const cols = [ancho - 4 * 52 - 40, 40, 52, 52, 52, 52];
    const cab = ['Nombre', 'Total', ...ESTADOS.map((e) => ESTADO_META[e].label)];
    const fila = (valores: string[], font = regular, fondo?: ReturnType<typeof rgb>) => {
      nuevaPaginaSi(20);
      if (fondo) page.drawRectangle({ x: M, y: y - 5, width: ancho, height: 18, color: fondo });
      let x = M + 4;
      valores.forEach((v, i) => {
        const max = cols[i] - 8;
        let t = v;
        while (font.widthOfTextAtSize(t, 9) > max && t.length > 4) t = `${t.slice(0, -2)}…`;
        page.drawText(t, { x, y, size: 9, font, color: tinta });
        x += cols[i];
      });
      y -= 18;
    };
    fila(cab, negrita, rgb(0.886, 0.91, 0.941));
    filas.forEach((f, i) =>
      fila([f.nombre, String(f.total), ...ESTADOS.map((e) => String(f.porEstado[e]))], regular, i % 2 ? rgb(0.973, 0.98, 0.988) : undefined),
    );
    if (filas.length === 0) fila(['Sin expedientes en el periodo']);
    y -= 12;
  };

  const porEsp = r.porEspecialidad.map((f) => ({ ...f, nombre: ESPECIALIDAD_LABEL[f.nombre] }));
  if (agrupacion === 'organo') {
    tabla('Carga de trabajo por juzgado', r.porOrgano);
    tabla('Carga de trabajo por especialidad', porEsp);
  } else {
    tabla('Carga de trabajo por especialidad', porEsp);
    tabla('Carga de trabajo por juzgado', r.porOrgano);
  }

  titulo('Ingresos por mes');
  for (const m of r.ingresosPorMes) {
    nuevaPaginaSi(18);
    page.drawText(m.mes, { x: M, y, size: 9, font: regular, color: tinta });
    page.drawText(String(m.total), { x: M + 80, y, size: 9, font: negrita, color: tinta });
    y -= 16;
  }
  if (r.ingresosPorMes.length === 0) page.drawText('Sin ingresos en el periodo.', { x: M, y, size: 9, font: regular, color: gris });

  // Pie en todas las páginas
  const paginas = doc.getPages();
  paginas.forEach((p, i) => {
    const origen = process.env.NEXT_PUBLIC_API_URL ? 'Fuente: API de expedientes' : 'Datos de demostración';
    p.drawText(`${origen} · Página ${i + 1} de ${paginas.length}`, { x: M, y: 24, size: 8, font: regular, color: gris });
  });

  const bytes = await doc.save();
  descargar(new Blob([bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' }), nombreArchivo(r, 'pdf'));
}
