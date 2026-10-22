import type { NextRequest } from 'next/server';
import { EXPEDIENTES_MOCK } from '@/lib/mock-data';
import { generarDocumentoPdf } from '@/lib/server/documento-pdf';

/**
 * GET /api/documentos/:anexoId           → PDF en línea (para el visor)
 * GET /api/documentos/:anexoId?descarga  → PDF como archivo adjunto
 *
 * Solo atiende el modo demostración. Con NEXT_PUBLIC_API_URL configurada, el frontend
 * pide los documentos al backend (GET /api/v1/anexos/:id/contenido).
 */
export async function GET(request: NextRequest, ctx: RouteContext<'/api/documentos/[anexoId]'>) {
  const { anexoId } = await ctx.params;

  for (const expediente of EXPEDIENTES_MOCK) {
    const anexo = expediente.anexos.find((x) => x.id === anexoId);
    if (!anexo) continue;
    const actuacion = expediente.actuaciones.find((a) => a.id === anexo.actuacionId);
    if (!actuacion) break;

    const pdf = await generarDocumentoPdf(expediente, actuacion);
    const disposicion = request.nextUrl.searchParams.has('descarga') ? 'attachment' : 'inline';

    return new Response(pdf.slice().buffer as ArrayBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${disposicion}; filename="${anexo.nombre}"`,
        'Content-Length': String(pdf.byteLength),
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  }

  return Response.json({ message: 'Documento no encontrado.' }, { status: 404 });
}
