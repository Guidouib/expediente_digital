import type { Especialidad, RolProcesal, TipoDocumento } from '../../domain/expediente.types';

export interface CrearExpedienteParteData {
  rol: RolProcesal;
  tipoDocumento: TipoDocumento;
  numeroDocumento: string;
  nombreCompleto: string;
  abogado?: string;
  domicilioProcesal?: string;
  casillaElectronica?: string;
}

export interface CrearExpedienteResultado {
  id: string;
  codigo: string;
}

export class CrearExpedienteCommand {
  constructor(
    readonly data: {
      codigo: string;
      especialidad: Especialidad;
      materia: string;
      sumilla?: string;
      organoJurisdiccional: string;
      juez?: string;
      secretario?: string;
      fechaInicio: string;
      montoPretension?: number;
      partes: CrearExpedienteParteData[];
    },
    readonly usuarioId?: string,
  ) {}
}
