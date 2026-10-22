import { randomUUID } from 'node:crypto';
import { AggregateRoot } from '../../../shared/domain/aggregate-root';
import { ValidationError } from '../../../shared/domain/errors';
import { Actuacion } from './entities/actuacion.entity';
import { ParteProcesal } from './entities/parte-procesal.entity';
import { ExpedienteCreadoEvent } from './events/expediente-creado.event';
import {
  ROLES_ACTIVOS,
  ROLES_PASIVOS,
  type Especialidad,
  type EstadoExpediente,
  type EtapaProcesal,
  type RolProcesal,
} from './expediente.types';
import type { CodigoExpediente } from './value-objects/codigo-expediente.vo';
import type { DocumentoIdentidad } from './value-objects/documento-identidad.vo';

export interface ExpedienteProps {
  id: string;
  codigo: CodigoExpediente;
  especialidad: Especialidad;
  materia: string;
  sumilla: string | null;
  organoJurisdiccional: string;
  juez: string | null;
  secretario: string | null;
  estado: EstadoExpediente;
  etapaActual: EtapaProcesal;
  fechaInicio: Date;
  fechaConclusion: Date | null;
  montoPretension: number | null;
  partes: ParteProcesal[];
  actuaciones: Actuacion[];
  version: number;
}

export interface NuevaParteInput {
  rol: RolProcesal;
  documento: DocumentoIdentidad;
  nombreCompleto: string;
  abogado?: string | null;
  domicilioProcesal?: string | null;
  casillaElectronica?: string | null;
}

export interface CrearExpedienteInput {
  codigo: CodigoExpediente;
  especialidad: Especialidad;
  materia: string;
  sumilla?: string | null;
  organoJurisdiccional: string;
  juez?: string | null;
  secretario?: string | null;
  fechaInicio: Date;
  montoPretension?: number | null;
  partes: NuevaParteInput[];
  usuarioRegistro?: string | null;
}

export class Expediente extends AggregateRoot {
  private constructor(private readonly props: ExpedienteProps) {
    super();
  }

  /** Factory con invariantes de negocio. Genera la actuación inicial y el evento de creación. */
  static crear(input: CrearExpedienteInput, hoy: Date = new Date(), generarId: () => string = randomUUID): Expediente {
    const materia = input.materia.trim();
    if (materia.length < 3) throw new ValidationError('La materia es obligatoria.');
    if (input.fechaInicio.getTime() > hoy.getTime()) {
      throw new ValidationError('La fecha de inicio no puede ser futura.');
    }
    if (input.fechaInicio.getFullYear() !== input.codigo.anio) {
      throw new ValidationError(
        `La fecha de inicio (${input.fechaInicio.getFullYear()}) no coincide con el año del código (${input.codigo.anio}).`,
      );
    }
    if (input.montoPretension != null && input.montoPretension < 0) {
      throw new ValidationError('El monto de la pretensión no puede ser negativo.');
    }

    const partes = input.partes.map(
      (p) =>
        new ParteProcesal({
          id: generarId(),
          rol: p.rol,
          documento: p.documento,
          nombreCompleto: p.nombreCompleto.trim(),
          abogado: p.abogado ?? null,
          domicilioProcesal: p.domicilioProcesal ?? null,
          casillaElectronica: p.casillaElectronica ?? null,
        }),
    );
    Expediente.validarPartes(partes);

    const actuacionInicial = new Actuacion({
      id: generarId(),
      numero: 1,
      tipo: 'ESCRITO',
      etapa: 'POSTULATORIA',
      titulo: input.especialidad === 'PENAL' ? 'Formalización de la investigación' : 'Ingreso de demanda',
      descripcion: `Se registra el expediente ${input.codigo.valor} (${materia}) ante ${input.organoJurisdiccional}.`,
      fecha: input.fechaInicio,
      folios: null,
      esHito: true,
      usuarioRegistro: input.usuarioRegistro ?? null,
    });

    const expediente = new Expediente({
      id: generarId(),
      codigo: input.codigo,
      especialidad: input.especialidad,
      materia,
      sumilla: input.sumilla?.trim() || null,
      organoJurisdiccional: input.organoJurisdiccional.trim(),
      juez: input.juez ?? null,
      secretario: input.secretario ?? null,
      estado: 'EN_TRAMITE',
      etapaActual: 'POSTULATORIA',
      fechaInicio: input.fechaInicio,
      fechaConclusion: null,
      montoPretension: input.montoPretension ?? null,
      partes,
      actuaciones: [actuacionInicial],
      version: 1,
    });

    expediente.registrarEvento(
      new ExpedienteCreadoEvent(
        expediente.id,
        expediente.codigo.valor,
        expediente.especialidad,
        partes.map((p) => p.documento.numero),
      ),
    );
    return expediente;
  }

  /** Reconstrucción desde persistencia: no valida ni emite eventos. */
  static rehidratar(props: ExpedienteProps): Expediente {
    return new Expediente(props);
  }

  private static validarPartes(partes: ParteProcesal[]): void {
    if (!partes.some((p) => ROLES_ACTIVOS.includes(p.rol))) {
      throw new ValidationError('El expediente requiere al menos una parte activa (demandante, agraviado o Ministerio Público).');
    }
    if (!partes.some((p) => ROLES_PASIVOS.includes(p.rol))) {
      throw new ValidationError('El expediente requiere al menos una parte pasiva (demandado o imputado).');
    }
    partes.forEach((parte, i) => {
      if (partes.slice(i + 1).some((otra) => parte.esMismaParte(otra))) {
        throw new ValidationError(
          `La parte ${parte.documento.tipo} ${parte.documento.numero} está duplicada con el rol ${parte.rol}.`,
        );
      }
    });
  }

  get id(): string {
    return this.props.id;
  }
  get codigo(): CodigoExpediente {
    return this.props.codigo;
  }
  get anio(): number {
    return this.props.codigo.anio;
  }
  get especialidad(): Especialidad {
    return this.props.especialidad;
  }
  get materia(): string {
    return this.props.materia;
  }
  get sumilla(): string | null {
    return this.props.sumilla;
  }
  get organoJurisdiccional(): string {
    return this.props.organoJurisdiccional;
  }
  get juez(): string | null {
    return this.props.juez;
  }
  get secretario(): string | null {
    return this.props.secretario;
  }
  get estado(): EstadoExpediente {
    return this.props.estado;
  }
  get etapaActual(): EtapaProcesal {
    return this.props.etapaActual;
  }
  get fechaInicio(): Date {
    return this.props.fechaInicio;
  }
  get fechaConclusion(): Date | null {
    return this.props.fechaConclusion;
  }
  get montoPretension(): number | null {
    return this.props.montoPretension;
  }
  get partes(): readonly ParteProcesal[] {
    return this.props.partes;
  }
  get actuaciones(): readonly Actuacion[] {
    return this.props.actuaciones;
  }
  get version(): number {
    return this.props.version;
  }
}
