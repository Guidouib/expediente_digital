import type { Metadata } from 'next';
import { Configuracion } from '@/components/modulos/configuracion';

export const metadata: Metadata = { title: 'Configuración' };

export default function ConfiguracionPage() {
  return <Configuracion />;
}
