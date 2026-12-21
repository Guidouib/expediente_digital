import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '@prisma/client';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

type ActuacionSeed = Omit<Prisma.ActuacionCreateWithoutExpedienteInput, 'id' | 'numero'>;

function actuaciones(items: ActuacionSeed[]): Prisma.ActuacionCreateNestedManyWithoutExpedienteInput {
  return { create: items.map((a, i) => ({ ...a, id: randomUUID(), numero: i + 1 })) };
}

const expedientes: Prisma.ExpedienteCreateInput[] = [
  {
    id: randomUUID(),
    codigo: '00221-2026-0-2101-JR-CI-01',
    anio: 2026,
    especialidad: 'CIVIL',
    materia: 'Obligación de dar suma de dinero',
    sumilla: 'Cobro de S/ 48,500.00 derivado de contrato de mutuo con garantía mobiliaria.',
    organoJurisdiccional: '1° Juzgado Civil de Puno',
    juez: 'Dra. Rosa Elena Apaza Ccori',
    secretario: 'Abg. Marco Antonio Ticona Flores',
    estado: 'EN_TRAMITE',
    etapaActual: 'PROBATORIA',
    fechaInicio: new Date('2026-02-09'),
    montoPretension: 48500,
    partes: {
      create: [
        { id: randomUUID(), rol: 'DEMANDANTE', tipoDocumento: 'RUC', numeroDocumento: '20448123457', nombreCompleto: 'Cooperativa de Ahorro y Crédito Altiplano Ltda.', abogado: 'Abg. Luis Huanca Pari' },
        { id: randomUUID(), rol: 'DEMANDADO', tipoDocumento: 'DNI', numeroDocumento: '41235678', nombreCompleto: 'Quispe Mamani, Juan Carlos', abogado: 'Abg. Silvia Condori Larico' },
      ],
    },
    actuaciones: actuaciones([
      { tipo: 'ESCRITO', etapa: 'POSTULATORIA', titulo: 'Ingreso de demanda', descripcion: 'Demanda de obligación de dar suma de dinero con 6 anexos.', fecha: new Date('2026-02-09T09:12:00-05:00'), folios: 24, esHito: true },
      { tipo: 'RESOLUCION', etapa: 'POSTULATORIA', titulo: 'Resolución N° 01: Admite demanda', descripcion: 'Se admite a trámite en vía de proceso sumarísimo y se corre traslado.', fecha: new Date('2026-02-20T11:40:00-05:00'), folios: 3, esHito: true },
      { tipo: 'ESCRITO', etapa: 'POSTULATORIA', titulo: 'Contestación de demanda', descripcion: 'El demandado contesta y propone tacha contra documento.', fecha: new Date('2026-03-12T16:05:00-05:00'), folios: 15 },
      { tipo: 'AUDIENCIA', etapa: 'PROBATORIA', titulo: 'Audiencia única', descripcion: 'Saneamiento, fijación de puntos controvertidos y admisión de medios probatorios.', fecha: new Date('2026-11-05T10:00:00-05:00'), esHito: true },
    ]),
  },
  {
    id: randomUUID(),
    codigo: '01023-2026-0-2101-JR-LA-01',
    anio: 2026,
    especialidad: 'LABORAL',
    materia: 'Pago de beneficios sociales',
    organoJurisdiccional: '1° Juzgado de Trabajo de Puno',
    juez: 'Dr. Edwin Coaquira Ramos',
    estado: 'OBSERVADO',
    etapaActual: 'POSTULATORIA',
    fechaInicio: new Date('2026-08-18'),
    montoPretension: 23870.5,
    partes: {
      create: [
        { id: randomUUID(), rol: 'DEMANDANTE', tipoDocumento: 'DNI', numeroDocumento: '70451236', nombreCompleto: 'Choque Vilca, María Isabel' },
        { id: randomUUID(), rol: 'DEMANDADO', tipoDocumento: 'RUC', numeroDocumento: '20601234565', nombreCompleto: 'Constructora Lago Sagrado S.A.C.' },
      ],
    },
    actuaciones: actuaciones([
      { tipo: 'ESCRITO', etapa: 'POSTULATORIA', titulo: 'Ingreso de demanda', descripcion: 'Demanda de pago de CTS, gratificaciones y vacaciones truncas.', fecha: new Date('2026-08-18T08:45:00-05:00'), esHito: true },
      { tipo: 'OBSERVACION', etapa: 'POSTULATORIA', titulo: 'Resolución N° 01: Declara inadmisible', descripcion: 'Se concede 5 días hábiles para adjuntar liquidación detallada.', fecha: new Date('2026-09-02T12:00:00-05:00'), esHito: true },
    ]),
  },
];

async function main(): Promise<void> {
  for (const data of expedientes) {
    await prisma.expediente.upsert({ where: { codigo: data.codigo }, create: data, update: {} });
  }
  console.log(`Seed completado: ${expedientes.length} expedientes.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
