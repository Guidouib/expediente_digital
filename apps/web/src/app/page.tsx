import { Suspense } from 'react';
import { ExpedientesDashboard } from '@/components/dashboard/expedientes-dashboard';
import { ResultsSkeleton } from '@/components/dashboard/results-skeleton';

export default function HomePage() {
  // useSearchParams() en el dashboard requiere un límite de Suspense para el prerender.
  return (
    <Suspense fallback={<ResultsSkeleton />}>
      <ExpedientesDashboard />
    </Suspense>
  );
}
