'use client';

import { motion } from 'framer-motion';
import { Briefcase, Building2, Fingerprint, Inbox, MapPin, UserRound } from 'lucide-react';
import { ROL_LABEL, ROLES_ACTIVOS, ROLES_PASIVOS, TIPO_DOCUMENTO_LABEL } from '@/lib/constants';
import type { ParteProcesal } from '@/lib/types';
import { cn } from '@/lib/utils';

interface Props {
  partes: ParteProcesal[];
  onVerFicha: (parteId: string) => void;
}

export function PartesProcesales({ partes, onVerFicha }: Props) {
  const grupos = [
    { titulo: 'Parte activa', items: partes.filter((p) => ROLES_ACTIVOS.includes(p.rol)), tono: 'bg-sello-600', tarjeta: 'border-l-sello-600 bg-blue-50/60' },
    { titulo: 'Parte pasiva', items: partes.filter((p) => ROLES_PASIVOS.includes(p.rol)), tono: 'bg-slate-700', tarjeta: 'border-l-slate-700 bg-slate-50' },
    {
      titulo: 'Otros intervinientes',
      items: partes.filter((p) => !ROLES_ACTIVOS.includes(p.rol) && !ROLES_PASIVOS.includes(p.rol)),
      tono: 'bg-slate-400',
      tarjeta: 'border-l-slate-400 bg-white',
    },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      {grupos.map((g) => (
        <section key={g.titulo}>
          <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <span className={cn('h-4 w-1.5 rounded-full', g.tono)} aria-hidden />
            {g.titulo}
          </h3>
          <ul className="grid gap-3 md:grid-cols-2">
            {g.items.map((p, i) => (
              <motion.li
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0, transition: { delay: i * 0.05 } }}
                className={cn('rounded-lg border border-l-4 border-slate-200 p-4 shadow-sm transition hover:shadow-md', g.tarjeta)}
              >
                <div className="flex items-start gap-3">
                  {p.tipoDocumento === 'RUC' ? (
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-700 shadow-sm ring-1 ring-inset ring-emerald-300" title="Persona jurídica">
                      <Building2 className="size-5" aria-hidden />
                    </span>
                  ) : (
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-100 text-blue-700 shadow-sm ring-1 ring-inset ring-blue-300" title="Persona natural">
                      <UserRound className="size-5" aria-hidden />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-sello-700">{ROL_LABEL[p.rol]}</p>
                    <p className="font-semibold leading-snug text-slate-900">{p.nombreCompleto}</p>
                    <p className="mt-0.5 font-mono text-xs text-slate-500">
                      <abbr title={TIPO_DOCUMENTO_LABEL[p.tipoDocumento]} className="no-underline">
                        {p.tipoDocumento}
                      </abbr>{' '}
                      {p.numeroDocumento}
                    </p>
                  </div>
                </div>
                <dl className="mt-3 space-y-1.5 text-xs text-slate-600">
                  {p.abogado && (
                    <div className="flex gap-2">
                      <dt>
                        <Briefcase className="size-3.5 text-violet-500" aria-label="Abogado" />
                      </dt>
                      <dd>{p.abogado}</dd>
                    </div>
                  )}
                  {p.domicilioProcesal && (
                    <div className="flex gap-2">
                      <dt>
                        <MapPin className="size-3.5 text-red-500" aria-label="Domicilio procesal" />
                      </dt>
                      <dd>{p.domicilioProcesal}</dd>
                    </div>
                  )}
                  {p.casillaElectronica && (
                    <div className="flex gap-2">
                      <dt>
                        <Inbox className="size-3.5 text-sky-600" aria-label="Casilla electrónica" />
                      </dt>
                      <dd>
                        Casilla electrónica <span className="font-mono">{p.casillaElectronica}</span>
                      </dd>
                    </div>
                  )}
                </dl>
                <button
                  type="button"
                  onClick={() => onVerFicha(p.id)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-sello-700 shadow-xs ring-1 ring-inset ring-sello-200 hover:bg-sello-50"
                >
                  <Fingerprint className="size-3.5" aria-hidden />
                  Ver ficha de {p.tipoDocumento === 'RUC' ? 'RUC' : 'identidad'}
                </button>
              </motion.li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
