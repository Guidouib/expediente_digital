import type { RolProcesal } from '../expediente.types';
import type { DocumentoIdentidad } from '../value-objects/documento-identidad.vo';

export interface ParteProcesalProps {
  id: string;
  rol: RolProcesal;
  documento: DocumentoIdentidad;
  nombreCompleto: string;
  abogado: string | null;
  domicilioProcesal: string | null;
  casillaElectronica: string | null;
}

export class ParteProcesal {
  constructor(private readonly props: ParteProcesalProps) {}

  get id(): string {
    return this.props.id;
  }
  get rol(): RolProcesal {
    return this.props.rol;
  }
  get documento(): DocumentoIdentidad {
    return this.props.documento;
  }
  get nombreCompleto(): string {
    return this.props.nombreCompleto;
  }
  get abogado(): string | null {
    return this.props.abogado;
  }
  get domicilioProcesal(): string | null {
    return this.props.domicilioProcesal;
  }
  get casillaElectronica(): string | null {
    return this.props.casillaElectronica;
  }

  /** Dos partes son la misma si comparten documento y rol en el proceso. */
  esMismaParte(otra: ParteProcesal): boolean {
    return this.rol === otra.rol && this.documento.equals(otra.documento);
  }
}
