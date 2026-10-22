import type { Metadata } from 'next';
import { Reportes } from '@/components/modulos/reportes';

export const metadata: Metadata = { title: 'Reportes' };

export default function ReportesPage() {
  return <Reportes />;
}
