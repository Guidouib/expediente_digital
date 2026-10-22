export interface DomainEvent {
  readonly nombre: string;
  readonly aggregateId: string;
  readonly ocurridoEn: Date;
  toPrimitives(): Record<string, unknown>;
}

/**
 * Raíz de agregado sin dependencias de framework: acumula eventos de dominio
 * que la capa de aplicación persiste (outbox) y publica tras el commit.
 */
export abstract class AggregateRoot {
  private eventos: DomainEvent[] = [];

  protected registrarEvento(evento: DomainEvent): void {
    this.eventos.push(evento);
  }

  get eventosPendientes(): readonly DomainEvent[] {
    return this.eventos;
  }

  extraerEventos(): DomainEvent[] {
    const eventos = this.eventos;
    this.eventos = [];
    return eventos;
  }
}
