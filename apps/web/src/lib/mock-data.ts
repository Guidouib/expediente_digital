// Datos de demostración. Nombres, documentos y órganos son ficticios.
import type {
  Actuacion,
  Anexo,
  Especialidad,
  EstadoExpediente,
  EtapaProcesal,
  ExpedienteDetalle,
  ParteProcesal,
  RolProcesal,
  TipoActuacion,
  TipoDocumento,
} from './types';
import { hashString } from './utils';

type ParteDef = [RolProcesal, TipoDocumento, string, string, string?];
type ActDef = [TipoActuacion, EtapaProcesal, string, string, string, boolean?];

interface ExpedienteDef {
  codigo: string;
  especialidad: Especialidad;
  materia: string;
  sumilla: string;
  organo: string;
  juez: string;
  secretario: string;
  estado: EstadoExpediente;
  etapa: EtapaProcesal;
  fechaConclusion?: string;
  monto?: number;
  partes: ParteDef[];
  actuaciones: ActDef[];
}

const DEFS: ExpedienteDef[] = [
  {
    codigo: '00221-2026-0-2101-JR-CI-01',
    especialidad: 'CIVIL',
    materia: 'Obligación de dar suma de dinero',
    sumilla: 'Cobro de S/ 48,500.00 derivado de un contrato de mutuo con garantía mobiliaria, más intereses legales, costas y costos.',
    organo: '1° Juzgado Civil de Puno',
    juez: 'Dra. Rosa Elena Apaza Ccori',
    secretario: 'Abg. Marco Antonio Ticona Flores',
    estado: 'EN_TRAMITE',
    etapa: 'PROBATORIA',
    monto: 48500,
    partes: [
      ['DEMANDANTE', 'RUC', '20448123457', 'Cooperativa de Ahorro y Crédito Altiplano Ltda.', 'Abg. Luis Alberto Huanca Pari'],
      ['DEMANDADO', 'DNI', '41235678', 'Quispe Mamani, Juan Carlos', 'Abg. Silvia Condori Larico'],
      ['TERCERO_LEGITIMADO', 'DNI', '42918734', 'Mamani Ccama, Rosa Luz'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2026-02-09T09:12', 'Ingreso de demanda', 'Demanda de obligación de dar suma de dinero. Se adjuntan contrato de mutuo, cronograma de pagos, carta notarial de requerimiento y estado de cuenta.', true],
      ['RESOLUCION', 'POSTULATORIA', '2026-02-20T11:40', 'Resolución N° 01: admite la demanda', 'Se admite a trámite en vía de proceso sumarísimo. Se corre traslado al demandado por el plazo de cinco días hábiles.', true],
      ['NOTIFICACION', 'POSTULATORIA', '2026-02-26T08:30', 'Notificación de la Resolución N° 01', 'Cédula diligenciada en el domicilio real del demandado. Se notificó también a la casilla electrónica del demandante.'],
      ['ESCRITO', 'POSTULATORIA', '2026-03-12T16:05', 'Contestación de demanda y tacha', 'El demandado contesta, niega parcialmente la deuda y formula tacha contra el estado de cuenta por falta de firma del gerente.'],
      ['DECRETO', 'POSTULATORIA', '2026-03-18T10:20', 'Decreto: se tiene por contestada la demanda', 'Se corre traslado de la tacha a la parte demandante por tres días.'],
      ['ESCRITO', 'POSTULATORIA', '2026-04-02T12:44', 'Absolución de tacha', 'La demandante absuelve la tacha y ofrece como prueba la exhibición del libro de actas del consejo de administración.'],
      ['RESOLUCION', 'PROBATORIA', '2026-09-30T09:00', 'Resolución N° 04: cita a audiencia única', 'Se fija audiencia única para el 5 de noviembre de 2026 a las 10:00 horas en la Sala 3 del Módulo Civil.', true],
      ['AUDIENCIA', 'PROBATORIA', '2026-11-05T10:00', 'Audiencia única', 'Saneamiento procesal, fijación de puntos controvertidos, admisión y actuación de medios probatorios.', true],
    ],
  },
  {
    codigo: '00458-2025-0-2101-JR-FC-02',
    especialidad: 'FAMILIA',
    materia: 'Alimentos',
    sumilla: 'Pensión de alimentos a favor de dos menores de edad. Se solicita el 40 % de los ingresos del demandado.',
    organo: '2° Juzgado de Familia de Puno',
    juez: 'Dr. Raúl Mendoza Cutipa',
    secretario: 'Abg. Gladys Pilco Yupanqui',
    estado: 'CONCLUIDO',
    etapa: 'EJECUCION',
    fechaConclusion: '2026-03-17',
    partes: [
      ['DEMANDANTE', 'DNI', '45781236', 'Ramos Flores, Lucía Fernanda', 'Abg. Pedro Cáceres Arpasi'],
      ['DEMANDADO', 'DNI', '43127859', 'Huanca Choque, Wilber'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2025-04-03T08:50', 'Ingreso de demanda de alimentos', 'Demanda con partidas de nacimiento y constancias de estudio de los menores.', true],
      ['RESOLUCION', 'POSTULATORIA', '2025-04-10T10:15', 'Resolución N° 01: admite la demanda y asigna alimentos provisionales', 'Asignación anticipada de S/ 600.00 mensuales.', true],
      ['ESCRITO', 'POSTULATORIA', '2025-05-06T15:30', 'Contestación de demanda', 'El demandado declara ingresos como trabajador independiente y ofrece una pensión de S/ 500.00.'],
      ['AUDIENCIA', 'PROBATORIA', '2025-07-15T09:30', 'Audiencia única', 'No se concilia. Se actúan los medios probatorios y las partes formulan alegatos orales.', true],
      ['SENTENCIA', 'DECISORIA', '2025-09-22T12:00', 'Sentencia: fundada en parte', 'Se fija una pensión de S/ 950.00 mensuales para ambos menores.', true],
      ['ESCRITO', 'IMPUGNATORIA', '2025-10-01T11:00', 'Recurso de apelación', 'El demandado apela el monto de la pensión fijada.'],
      ['RESOLUCION', 'IMPUGNATORIA', '2026-02-11T09:40', 'Sentencia de vista: confirma la sentencia', 'La Sala Civil confirma la sentencia apelada.', true],
      ['RESOLUCION', 'EJECUCION', '2026-03-17T10:00', 'Resolución: requiere el cumplimiento y archiva', 'Se tiene por cumplida la liquidación de pensiones devengadas.', true],
    ],
  },
  {
    codigo: '01023-2026-0-2101-JR-LA-01',
    especialidad: 'LABORAL',
    materia: 'Pago de beneficios sociales',
    sumilla: 'Pago de CTS, gratificaciones y vacaciones truncas por un vínculo laboral de 3 años y 4 meses.',
    organo: '1° Juzgado de Trabajo de Puno',
    juez: 'Dr. Edwin Coaquira Ramos',
    secretario: 'Abg. Yesenia Turpo Calla',
    estado: 'OBSERVADO',
    etapa: 'POSTULATORIA',
    monto: 23870.5,
    partes: [
      ['DEMANDANTE', 'DNI', '70451236', 'Choque Vilca, María Isabel', 'Abg. Daniel Paucar Quispe'],
      ['DEMANDADO', 'RUC', '20601234565', 'Constructora Lago Sagrado S.A.C.'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2026-08-18T08:45', 'Ingreso de demanda', 'Demanda laboral con boletas de pago, contrato y certificado de trabajo.', true],
      ['OBSERVACION', 'POSTULATORIA', '2026-09-02T12:00', 'Resolución N° 01: declara inadmisible la demanda', 'Se concede un plazo de cinco días hábiles para adjuntar la liquidación detallada por concepto y período.', true],
      ['NOTIFICACION', 'POSTULATORIA', '2026-09-04T09:10', 'Notificación electrónica de la Resolución N° 01', 'Depositada en la casilla electrónica del abogado de la demandante.'],
    ],
  },
  {
    codigo: '00087-2026-14-2101-JR-PE-03',
    especialidad: 'PENAL',
    materia: 'Hurto agravado',
    sumilla: 'Sustracción de equipos de cómputo de un local comercial durante la madrugada, con destreza y concurso de dos personas.',
    organo: '3° Juzgado Penal Unipersonal de Puno',
    juez: 'Dr. Alfredo Zea Machaca',
    secretario: 'Abg. Nilda Huaman Apaza',
    estado: 'EN_TRAMITE',
    etapa: 'PROBATORIA',
    partes: [
      ['MINISTERIO_PUBLICO', 'RUC', '20450987655', '2° Fiscalía Provincial Penal Corporativa'],
      ['AGRAVIADO', 'RUC', '20480112238', 'Inversiones Titikaka E.I.R.L.'],
      ['IMPUTADO', 'DNI', '74512983', 'Calsin Mamani, Elvis Roger', 'Defensa Pública: Abg. Karen Lipa Ari'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2026-01-22T17:30', 'Requerimiento acusatorio', 'El fiscal formula acusación y solicita 6 años de pena privativa de libertad.', true],
      ['AUDIENCIA', 'POSTULATORIA', '2026-03-05T09:00', 'Audiencia de control de acusación', 'Se admiten los medios probatorios y se dicta el auto de enjuiciamiento.', true],
      ['RESOLUCION', 'PROBATORIA', '2026-03-20T13:10', 'Auto de citación a juicio oral', 'Se cita a juicio oral para el 22 de abril de 2026.'],
      ['AUDIENCIA', 'PROBATORIA', '2026-04-22T09:00', 'Instalación de juicio oral', 'Alegatos de apertura. El acusado no admite los cargos.', true],
      ['AUDIENCIA', 'PROBATORIA', '2026-06-10T09:00', 'Continuación de juicio: examen de testigos', 'Se examina a dos testigos de cargo y al perito de valorización.'],
      ['AUDIENCIA', 'PROBATORIA', '2026-10-28T09:00', 'Continuación de juicio: oralización de documentales', 'Programada en la Sala de audiencias N° 2.'],
    ],
  },
  {
    codigo: '00312-2025-0-2101-JR-CA-01',
    especialidad: 'CONTENCIOSO_ADMINISTRATIVO',
    materia: 'Nulidad de resolución administrativa',
    sumilla: 'Nulidad de la resolución que impuso una multa de 8 UIT por presunta infracción a la normativa de saneamiento.',
    organo: 'Juzgado Contencioso Administrativo de Puno',
    juez: 'Dra. Carmen Gutiérrez Velásquez',
    secretario: 'Abg. Hugo Quisocala Pari',
    estado: 'EN_TRAMITE',
    etapa: 'DECISORIA',
    monto: 42800,
    partes: [
      ['DEMANDANTE', 'RUC', '20607788121', 'Agroindustrias Andinas del Sur S.A.'],
      ['DEMANDADO', 'RUC', '20450987655', 'Entidad Prestadora de Servicios de Saneamiento Altiplano S.A.'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2025-06-12T10:30', 'Ingreso de demanda', 'Se impugna la resolución de multa por vulnerar el debido procedimiento.', true],
      ['RESOLUCION', 'POSTULATORIA', '2025-06-30T12:15', 'Admite la demanda en vía especial', 'Se requiere a la entidad el expediente administrativo.', true],
      ['ESCRITO', 'POSTULATORIA', '2025-08-04T16:45', 'Contestación y remisión del expediente administrativo', 'La entidad sostiene la legalidad del acto impugnado.'],
      ['RESOLUCION', 'PROBATORIA', '2025-11-20T09:00', 'Saneamiento y fijación de puntos controvertidos', 'Se prescinde de audiencia por tratarse de un asunto de puro derecho.', true],
      ['DECRETO', 'DECISORIA', '2026-07-08T11:30', 'Autos para sentenciar', 'Se remiten los autos al despacho para emitir sentencia.', true],
    ],
  },
  {
    codigo: '00990-2024-0-2101-JR-CI-02',
    especialidad: 'CIVIL',
    materia: 'Desalojo por ocupación precaria',
    sumilla: 'Restitución de un inmueble ubicado en el barrio Bellavista, ocupado sin título.',
    organo: '2° Juzgado Civil de Puno',
    juez: 'Dr. Jorge Luis Apaza Mamani',
    secretario: 'Abg. Fiorella Chambi Laura',
    estado: 'CONCLUIDO',
    etapa: 'EJECUCION',
    fechaConclusion: '2025-12-04',
    partes: [
      ['DEMANDANTE', 'DNI', '01234987', 'Vilca de Pari, Teodora'],
      ['DEMANDADO', 'DNI', '46871203', 'Ccallo Quispe, Freddy'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2024-09-16T09:00', 'Ingreso de demanda', 'Demanda de desalojo con copia literal de la partida registral.', true],
      ['RESOLUCION', 'POSTULATORIA', '2024-09-27T10:00', 'Admite la demanda', 'Proceso sumarísimo.', true],
      ['AUDIENCIA', 'PROBATORIA', '2025-01-21T11:00', 'Audiencia única', 'El demandado no asiste. Se actúan los medios probatorios.', true],
      ['SENTENCIA', 'DECISORIA', '2025-03-10T12:30', 'Sentencia: fundada', 'Se ordena la restitución del inmueble en seis días.', true],
      ['RESOLUCION', 'EJECUCION', '2025-12-04T09:00', 'Lanzamiento ejecutado', 'Se restituye la posesión del inmueble a la demandante.', true],
    ],
  },
  {
    codigo: '00045-2026-0-2101-JR-CO-01',
    especialidad: 'CONSTITUCIONAL',
    materia: 'Proceso de amparo',
    sumilla: 'Amparo por presunta vulneración del derecho al trabajo tras un cese sin expresión de causa.',
    organo: 'Juzgado Constitucional de Puno',
    juez: 'Dra. Patricia Llanos Cahui',
    secretario: 'Abg. Rubén Ari Huanca',
    estado: 'EN_TRAMITE',
    etapa: 'POSTULATORIA',
    partes: [
      ['DEMANDANTE', 'DNI', '72018345', 'Pari Condori, Sandra Milagros', 'Abg. Óscar Yucra Ticona'],
      ['DEMANDADO', 'RUC', '20601234565', 'Constructora Lago Sagrado S.A.C.'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2026-07-21T08:20', 'Ingreso de demanda de amparo', 'Se solicita la reposición en el puesto de trabajo.', true],
      ['RESOLUCION', 'POSTULATORIA', '2026-08-05T09:45', 'Admite la demanda', 'Se corre traslado por diez días hábiles.', true],
      ['ESCRITO', 'POSTULATORIA', '2026-09-03T15:20', 'Contestación de demanda', 'La demandada deduce excepción de incompetencia por razón de materia.'],
    ],
  },
  {
    codigo: '00733-2025-0-2101-JR-LA-02',
    especialidad: 'LABORAL',
    materia: 'Desnaturalización de contrato',
    sumilla: 'Reconocimiento de vínculo laboral a plazo indeterminado tras sucesivos contratos de locación de servicios.',
    organo: '2° Juzgado de Trabajo de Puno',
    juez: 'Dr. Iván Huarachi Coila',
    secretario: 'Abg. Ruth Mamani Ticona',
    estado: 'OBSERVADO',
    etapa: 'IMPUGNATORIA',
    partes: [
      ['DEMANDANTE', 'DNI', '44218907', 'Larico Apaza, Edgar Fidel', 'Abg. Luz Marina Calla Yupanqui'],
      ['DEMANDADO', 'RUC', '20448123457', 'Cooperativa de Ahorro y Crédito Altiplano Ltda.'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2025-05-14T09:30', 'Ingreso de demanda', 'Se adjuntan 38 recibos por honorarios y correos institucionales.', true],
      ['AUDIENCIA', 'POSTULATORIA', '2025-07-02T10:00', 'Audiencia de conciliación', 'Las partes no concilian.'],
      ['AUDIENCIA', 'PROBATORIA', '2025-10-09T09:00', 'Audiencia de juzgamiento', 'Actuación probatoria y alegatos.', true],
      ['SENTENCIA', 'DECISORIA', '2025-12-15T12:00', 'Sentencia: fundada', 'Se declara la existencia de un contrato de trabajo a plazo indeterminado.', true],
      ['ESCRITO', 'IMPUGNATORIA', '2026-01-08T16:10', 'Recurso de apelación', 'La demandada apela la sentencia.'],
      ['OBSERVACION', 'IMPUGNATORIA', '2026-01-20T10:30', 'Observa la apelación: falta tasa judicial', 'Se otorgan dos días para presentar el arancel judicial.', true],
    ],
  },
  {
    codigo: '00128-2026-0-2101-JR-FC-01',
    especialidad: 'FAMILIA',
    materia: 'Tenencia y custodia',
    sumilla: 'Tenencia exclusiva de un menor de 7 años y régimen de visitas a favor del otro progenitor.',
    organo: '1° Juzgado de Familia de Puno',
    juez: 'Dra. Mónica Ticona Arias',
    secretario: 'Abg. Javier Apaza Luque',
    estado: 'EN_TRAMITE',
    etapa: 'PROBATORIA',
    partes: [
      ['DEMANDANTE', 'DNI', '46602318', 'Quispe Ari, Wilfredo', 'Abg. Nancy Flores Pari'],
      ['DEMANDADO', 'DNI', '47219034', 'Mamani Coila, Yeny Rocío'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2026-03-02T10:15', 'Ingreso de demanda de tenencia', 'Se adjuntan un informe psicológico y constancias escolares.', true],
      ['RESOLUCION', 'POSTULATORIA', '2026-03-16T11:00', 'Admite la demanda', 'Se dispone evaluación del equipo multidisciplinario.', true],
      ['ESCRITO', 'POSTULATORIA', '2026-04-20T09:40', 'Contestación de demanda', 'La demandada solicita tenencia compartida.'],
      ['AUDIENCIA', 'PROBATORIA', '2026-10-21T15:00', 'Audiencia única y entrevista al menor', 'Programada con presencia del equipo multidisciplinario.', true],
    ],
  },
  {
    codigo: '00561-2024-0-2101-JR-PE-01',
    especialidad: 'PENAL',
    materia: 'Omisión a la asistencia familiar',
    sumilla: 'Incumplimiento de pensiones devengadas por S/ 6,240.00 ordenadas en un proceso de alimentos.',
    organo: '1° Juzgado Penal Unipersonal de Puno',
    juez: 'Dr. Ricardo Pacompía Luna',
    secretario: 'Abg. Diana Quispe Huanca',
    estado: 'ARCHIVADO',
    etapa: 'EJECUCION',
    fechaConclusion: '2025-06-30',
    partes: [
      ['MINISTERIO_PUBLICO', 'RUC', '20450987655', '1° Fiscalía Provincial Penal Corporativa'],
      ['AGRAVIADO', 'DNI', '78123450', 'Menor de iniciales A.R.Q. (representado por su madre)'],
      ['IMPUTADO', 'DNI', '41890276', 'Ramos Ccama, Héctor'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2024-05-07T09:00', 'Acusación directa', 'Se acusa por omisión a la asistencia familiar.', true],
      ['AUDIENCIA', 'PROBATORIA', '2024-08-13T10:00', 'Juicio oral: conclusión anticipada', 'El acusado acepta los cargos y la reparación civil.', true],
      ['SENTENCIA', 'DECISORIA', '2024-08-13T13:00', 'Sentencia conformada', 'Pena suspendida de un año, sujeta al pago de los devengados.', true],
      ['RESOLUCION', 'EJECUCION', '2025-06-30T09:00', 'Rehabilitación y archivo definitivo', 'Se acredita el pago total de los devengados.', true],
    ],
  },
  {
    codigo: '00512-2026-0-2101-JP-FC-01',
    especialidad: 'FAMILIA',
    materia: 'Alimentos',
    sumilla: 'Pensión de alimentos a favor de dos menores de edad, equivalente al 40 % de los ingresos del demandado.',
    organo: '2° Juzgado de Paz Letrado de Puno',
    juez: 'Dr. Raúl Enrique Coaquira Vilca',
    secretario: 'Abg. Nelly Paricahua Quispe',
    estado: 'EN_TRAMITE',
    etapa: 'PROBATORIA',
    partes: [
      ['DEMANDANTE', 'DNI', '46120983', 'Huanca Turpo, Lucía Marleny', 'Abg. Pedro Pablo Ari Choque'],
      ['DEMANDADO', 'DNI', '44781236', 'Cutipa Mamani, Freddy Alberto', 'Abg. Gladys Yupanqui Condori'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2026-04-14T09:20', 'Demanda de alimentos', 'Se adjuntan partidas de nacimiento de los menores y boletas de pago del demandado.', true],
      ['RESOLUCION', 'POSTULATORIA', '2026-04-22T10:00', 'Resolución N° 01: admite la demanda y fija asignación anticipada', 'Asignación anticipada de S/ 600.00 mensuales mientras dure el proceso.', true],
      ['ESCRITO', 'POSTULATORIA', '2026-05-20T15:10', 'Contestación de demanda', 'El demandado alega tener otra carga familiar y ofrece S/ 450.00 mensuales.'],
      ['RESOLUCION', 'PROBATORIA', '2026-10-14T11:30', 'Resolución N° 03: cita a audiencia única', 'Se fija audiencia única para el 28 de octubre de 2026.', true],
      ['AUDIENCIA', 'PROBATORIA', '2026-10-28T09:00', 'Audiencia única', 'Conciliación, saneamiento y actuación de pruebas.', true],
    ],
  },
  {
    codigo: '00274-2025-0-2101-JR-FC-01',
    especialidad: 'FAMILIA',
    materia: 'Divorcio por causal',
    sumilla: 'Divorcio por la causal de separación de hecho por más de cuatro años, con régimen de alimentos y liquidación de gananciales.',
    organo: '1° Juzgado de Familia de Puno',
    juez: 'Dra. Mónica Ticona Arias',
    secretario: 'Abg. Javier Apaza Luque',
    estado: 'CONCLUIDO',
    etapa: 'EJECUCION',
    fechaConclusion: '2026-07-10',
    partes: [
      ['DEMANDANTE', 'DNI', '40219876', 'Pacompía Larico, Germán', 'Abg. Óscar Rubén Mamani Apaza'],
      ['DEMANDADO', 'DNI', '41557320', 'Zapana Quispe, Elena Rosario', 'Abg. Karina Flores Cahui'],
      ['MINISTERIO_PUBLICO', 'RUC', '20450987655', '2° Fiscalía Provincial de Familia de Puno'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2025-03-03T10:15', 'Demanda de divorcio', 'Se acredita separación de hecho desde 2019 con constancia policial.', true],
      ['RESOLUCION', 'POSTULATORIA', '2025-03-17T09:00', 'Resolución N° 01: admite la demanda', 'Se tramita en vía de conocimiento con citación al Ministerio Público.', true],
      ['AUDIENCIA', 'PROBATORIA', '2025-09-24T10:00', 'Audiencia de pruebas', 'Declaraciones de parte y testimoniales.', true],
      ['SENTENCIA', 'DECISORIA', '2026-02-05T12:00', 'Sentencia: fundada la demanda', 'Se declara disuelto el vínculo matrimonial.', true],
      ['RESOLUCION', 'EJECUCION', '2026-07-10T09:30', 'Resolución N° 15: consentida la sentencia', 'Se ordena la inscripción en RENIEC y SUNARP.', true],
    ],
  },
  {
    codigo: '00189-2026-0-2101-JR-LA-01',
    especialidad: 'LABORAL',
    materia: 'Indemnización por despido arbitrario',
    sumilla: 'Pago de indemnización por despido arbitrario y beneficios sociales impagos por S/ 21,300.00.',
    organo: '1° Juzgado de Trabajo de Puno',
    juez: 'Dr. Wilber Quispe Mendoza',
    secretario: 'Abg. Rosa Choquehuanca Ito',
    estado: 'OBSERVADO',
    etapa: 'POSTULATORIA',
    monto: 21300,
    partes: [
      ['DEMANDANTE', 'DNI', '47320198', 'Cahuana Ramos, Yuri Alexander', 'Abg. Dante Coila Machaca'],
      ['DEMANDADO', 'RUC', '20601234567', 'Transportes Lago Azul S.A.C.'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2026-09-21T08:45', 'Demanda laboral', 'Se adjuntan boletas de pago, contrato y carta de despido.', true],
      ['OBSERVACION', 'POSTULATORIA', '2026-10-09T10:20', 'Resolución N° 01: declara inadmisible la demanda', 'Se otorga un plazo de cinco días para precisar el cálculo de la indemnización.', true],
    ],
  },
  {
    codigo: '00045-2026-0-2101-SP-CI-01',
    especialidad: 'CIVIL',
    materia: 'Desalojo por falta de pago (apelación)',
    sumilla: 'Apelación de la sentencia que ordenó el desalojo del inmueble ubicado en el Jr. Lima 455, Puno.',
    organo: 'Sala Civil de Puno',
    juez: 'Dr. Ernesto Velásquez Mamani (ponente)',
    secretario: 'Abg. Iris Machaca Flores',
    estado: 'EN_TRAMITE',
    etapa: 'IMPUGNATORIA',
    partes: [
      ['DEMANDANTE', 'DNI', '01298765', 'Arias Calsín, Teófilo', 'Abg. Martha Luque Vilca'],
      ['DEMANDADO', 'DNI', '42187654', 'Condori Chura, Mercedes', 'Abg. Fidel Ccallo Pari'],
    ],
    actuaciones: [
      ['RESOLUCION', 'IMPUGNATORIA', '2026-08-04T09:00', 'Concesorio de apelación', 'Se eleva el expediente a la Sala Civil con efecto suspensivo.', true],
      ['DECRETO', 'IMPUGNATORIA', '2026-08-19T10:00', 'Decreto: autos en Sala', 'Se señala fecha para la vista de la causa.'],
      ['AUDIENCIA', 'IMPUGNATORIA', '2026-11-12T08:30', 'Vista de la causa', 'Informe oral de los abogados de ambas partes.', true],
    ],
  },
  {
    codigo: '00610-2023-0-2101-JR-CI-01',
    especialidad: 'CIVIL',
    materia: 'Ejecución de acta de conciliación',
    sumilla: 'Ejecución de acta de conciliación extrajudicial por S/ 9,800.00.',
    organo: '1° Juzgado Civil de Puno',
    juez: 'Dra. Rosa Elena Apaza Ccori',
    secretario: 'Abg. Marco Antonio Ticona Flores',
    estado: 'ARCHIVADO',
    etapa: 'EJECUCION',
    fechaConclusion: '2025-02-14',
    monto: 9800,
    partes: [
      ['DEMANDANTE', 'RUC', '20448987651', 'Comercial Andina del Sur E.I.R.L.', 'Abg. Luis Alberto Huanca Pari'],
      ['DEMANDADO', 'DNI', '02415678', 'Velasco Ticona, Andrés'],
    ],
    actuaciones: [
      ['ESCRITO', 'POSTULATORIA', '2023-11-06T10:00', 'Demanda de ejecución', 'Se adjunta acta de conciliación con acuerdo total.', true],
      ['RESOLUCION', 'EJECUCION', '2024-01-15T09:00', 'Mandato de ejecución', 'Se requiere el pago en cinco días bajo apercibimiento de embargo.', true],
      ['RESOLUCION', 'EJECUCION', '2025-02-14T11:00', 'Archivo por abandono', 'Más de cuatro meses sin impulso procesal de la parte ejecutante.', true],
    ],
  },
];

const USUARIOS = ['mesa.partes', 'secretaria', 'esp.legal', 'notificaciones'];
const CON_ANEXO: TipoActuacion[] = ['ESCRITO', 'RESOLUCION', 'SENTENCIA', 'OBSERVACION'];
const PREFIJO_DOCUMENTO: Record<TipoActuacion, string> = {
  ESCRITO: 'escrito',
  DECRETO: 'decreto',
  RESOLUCION: 'resolucion',
  AUDIENCIA: 'acta',
  NOTIFICACION: 'cedula',
  SENTENCIA: 'sentencia',
  OBSERVACION: 'resolucion',
};

function nombreDocumento(a: Actuacion): string {
  const prefijo = PREFIJO_DOCUMENTO[a.tipo];
  const titulo = slug(a.titulo);
  return `${String(a.numero).padStart(3, '0')}-${titulo.startsWith(prefijo) ? titulo : `${prefijo}-${titulo}`}.pdf`;
}

function slug(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
    .slice(0, 48);
}

function construir(def: ExpedienteDef): ExpedienteDetalle {
  const id = `exp-${hashString(def.codigo).toString(16)}`;
  const ahora = Date.now();

  const partes: ParteProcesal[] = def.partes.map(([rol, tipoDocumento, numeroDocumento, nombreCompleto, abogado], i) => ({
    id: `${id}-p${i}`,
    rol,
    tipoDocumento,
    numeroDocumento,
    nombreCompleto,
    abogado: abogado ?? null,
    domicilioProcesal: abogado ? `Jr. Deústua ${200 + (hashString(numeroDocumento) % 600)}, Of. ${(i + 1) * 101}, Puno` : null,
    casillaElectronica: abogado ? String(10000 + (hashString(nombreCompleto) % 89999)) : null,
  }));

  const actuaciones: Actuacion[] = def.actuaciones.map(([tipo, etapa, fecha, titulo, descripcion, esHito], i) => ({
    id: `${id}-a${i + 1}`,
    numero: i + 1,
    tipo,
    etapa,
    titulo,
    descripcion,
    fecha: new Date(`${fecha}:00-05:00`).toISOString(),
    folios: CON_ANEXO.includes(tipo) ? 2 + (hashString(titulo) % 28) : null,
    esHito: esHito ?? false,
    usuarioRegistro: USUARIOS[hashString(titulo) % USUARIOS.length],
  }));

  // Toda actuación ya realizada tiene su documento digitalizado; las programadas aún no.
  const anexos: Anexo[] = actuaciones
    .filter((a) => new Date(a.fecha).getTime() <= ahora)
    .map((a) => ({
      id: `${a.id}-x`,
      actuacionId: a.id,
      nombre: nombreDocumento(a),
      mimeType: 'application/pdf',
      tamanoBytes: 3_400 + (hashString(a.id) % 1_600),
      createdAt: a.fecha,
    }));

  const pasadas = actuaciones.filter((a) => new Date(a.fecha).getTime() <= ahora);
  const ultima = pasadas[pasadas.length - 1];

  return {
    id,
    codigo: def.codigo,
    anio: Number(def.codigo.slice(6, 10)),
    especialidad: def.especialidad,
    materia: def.materia,
    organoJurisdiccional: def.organo,
    estado: def.estado,
    etapaActual: def.etapa,
    fechaInicio: actuaciones[0].fecha.slice(0, 10),
    totalActuaciones: actuaciones.length,
    ultimaActuacion: ultima ? { fecha: ultima.fecha, titulo: ultima.titulo } : null,
    partesPrincipales: partes
      .filter((p) => ['DEMANDANTE', 'DEMANDADO', 'AGRAVIADO', 'IMPUTADO'].includes(p.rol))
      .map((p) => ({ rol: p.rol, nombreCompleto: p.nombreCompleto })),
    sumilla: def.sumilla,
    juez: def.juez,
    secretario: def.secretario,
    fechaConclusion: def.fechaConclusion ?? null,
    montoPretension: def.monto ?? null,
    partes,
    actuaciones,
    anexos,
  };
}

export const EXPEDIENTES_MOCK: ExpedienteDetalle[] = DEFS.map(construir);
