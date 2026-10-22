import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../../shared/prisma/prisma.service';
import type { Expediente } from '../../domain/expediente.aggregate';
import { ExpedienteDuplicadoError } from '../../domain/expediente.errors';
import type { ExpedienteRepository } from '../../domain/expediente.repository';
import type { CodigoExpediente } from '../../domain/value-objects/codigo-expediente.vo';
import { toCreateInput } from './expediente.mappers';

/** Adaptador de escritura: agregado + outbox en una única transacción. */
@Injectable()
export class PrismaExpedienteRepository implements ExpedienteRepository {
  constructor(private readonly prisma: PrismaService) {}

  async existeCodigo(codigo: CodigoExpediente): Promise<boolean> {
    const count = await this.prisma.expediente.count({ where: { codigo: codigo.valor } });
    return count > 0;
  }

  async insertar(expediente: Expediente): Promise<void> {
    const eventos = expediente.eventosPendientes;
    try {
      await this.prisma.$transaction([
        this.prisma.expediente.create({ data: toCreateInput(expediente) }),
        this.prisma.outboxEvent.createMany({
          data: eventos.map((ev) => ({
            aggregateId: ev.aggregateId,
            tipo: ev.nombre,
            payload: ev.toPrimitives() as Prisma.InputJsonObject,
            ocurridoEn: ev.ocurridoEn,
          })),
        }),
      ]);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ExpedienteDuplicadoError(expediente.codigo.valor);
      }
      throw error;
    }
  }
}
