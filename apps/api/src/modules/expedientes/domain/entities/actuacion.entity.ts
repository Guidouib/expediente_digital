import type { EtapaProcesal, TipoActuacion } from '../expediente.types';

export interface ActuacionProps {
  id: string;
  numero: number;
  tipo: TipoActuacion;
  etapa: EtapaProcesal;
  titulo: string;
  descripcion: string;
  fecha: Date;
  folios: number | null;
  esHito: boolean;
  usuarioRegistro: string | null;
}

export class Actuacion {
  constructor(private readonly props: ActuacionProps) {}

  get id(): string {
    return this.props.id;
  }
  get numero(): number {
    return this.props.numero;
  }
  get tipo(): TipoActuacion {
    return this.props.tipo;
  }
  get etapa(): EtapaProcesal {
    return this.props.etapa;
  }
  get titulo(): string {
    return this.props.titulo;
  }
  get descripcion(): string {
    return this.props.descripcion;
  }
  get fecha(): Date {
    return this.props.fecha;
  }
  get folios(): number | null {
    return this.props.folios;
  }
  get esHito(): boolean {
    return this.props.esHito;
  }
  get usuarioRegistro(): string | null {
    return this.props.usuarioRegistro;
  }
}
