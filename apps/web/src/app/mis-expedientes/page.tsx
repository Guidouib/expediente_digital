import type { Metadata } from 'next';
import { MisExpedientes } from '@/components/modulos/mis-expedientes';

export const metadata: Metadata = { title: 'Mis expedientes' };

export default function MisExpedientesPage() {
  return <MisExpedientes />;
}
