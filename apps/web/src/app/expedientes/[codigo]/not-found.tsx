import { FolderX } from 'lucide-react';
import Link from 'next/link';

export default function ExpedienteNoEncontrado() {
  return (
    <div className="mx-auto max-w-lg py-20 text-center">
      <FolderX className="mx-auto size-12 text-slate-400" aria-hidden />
      <h1 className="mt-4 font-display text-2xl font-semibold text-tinta">No existe un expediente con ese número</h1>
      <p className="mt-2 text-slate-600">
        Verifique los siete segmentos del código, por ejemplo <span className="font-mono text-sm">00221-2026-0-2101-JR-CI-01</span>.
      </p>
      <Link href="/" className="mt-6 inline-block rounded-lg bg-tinta px-5 py-2.5 text-sm font-semibold text-white hover:bg-tinta-soft">
        Volver a la consulta
      </Link>
    </div>
  );
}
