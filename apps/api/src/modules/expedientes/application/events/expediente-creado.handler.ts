import { Logger } from '@nestjs/common';
import { EventsHandler, type IEventHandler } from '@nestjs/cqrs';
import { ExpedienteCreadoEvent } from '../../domain/events/expediente-creado.event';

/**
 * Reacción in-process (best effort). Integraciones que requieren entrega garantizada
 * (indexación, notificación a casillas, pre-cálculo de resúmenes IA) consumen el outbox.
 */
@EventsHandler(ExpedienteCreadoEvent)
export class ExpedienteCreadoHandler implements IEventHandler<ExpedienteCreadoEvent> {
  private readonly logger = new Logger(ExpedienteCreadoHandler.name);

  handle(event: ExpedienteCreadoEvent): void {
    this.logger.log(`Expediente ${event.codigo} (${event.especialidad}) registrado con ${event.documentosPartes.length} partes.`);
  }
}
