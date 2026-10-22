import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ExpedienteView } from '@/components/expediente/expediente-view';
import { obtenerExpediente } from '@/lib/api';

// Deduplica la petición entre generateMetadata y la página.
const getExpediente = cache((codigo: string) => obtenerExpediente(decodeURIComponent(codigo)));

type Params = { params: Promise<{ codigo: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { codigo } = await params;
  const expediente = await getExpediente(codigo);
  return { title: expediente ? `${expediente.codigo} · ${expediente.materia}` : 'Expediente no encontrado' };
}

export default async function ExpedientePage({ params }: Params) {
  const { codigo } = await params;
  const expediente = await getExpediente(codigo);
  if (!expediente) notFound();
  return <ExpedienteView expediente={expediente} />;
}
