import { Inject } from '@nestjs/common';
import { CommandHandler, EventBus, type ICommandHandler } from '@nestjs/cqrs';
import { Expediente } from '../../domain/expediente.aggregate';
import { ExpedienteDuplicadoError } from '../../domain/expediente.errors';
import { EXPEDIENTE_REPOSITORY, type ExpedienteRepository } from '../../domain/expediente.repository';
import { CodigoExpediente } from '../../domain/value-objects/codigo-expediente.vo';
import { DocumentoIdentidad } from '../../domain/value-objects/documento-identidad.vo';
import { CrearExpedienteCommand, type CrearExpedienteResultado } from './crear-expediente.command';

@CommandHandler(CrearExpedienteCommand)
export class CrearExpedienteHandler implements ICommandHandler<CrearExpedienteCommand, CrearExpedienteResultado> {
  constructor(
    @Inject(EXPEDIENTE_REPOSITORY) private readonly repository: ExpedienteRepository,
    private readonly eventBus: EventBus,
  ) {}

  async execute({ data, usuarioId }: CrearExpedienteCommand): Promise<CrearExpedienteResultado> {
    const codigo = CodigoExpediente.crear(data.codigo);

    // Chequeo temprano para dar un error claro; la restricción UNIQUE en BD
    // sigue siendo la garantía final frente a condiciones de carrera.
    if (await this.repository.existeCodigo(codigo)) {
      throw new ExpedienteDuplicadoError(codigo.valor);
    }

    const expediente = Expediente.crear({
      codigo,
      especialidad: data.especialidad,
      materia: data.materia,
      sumilla: data.sumilla,
      organoJurisdiccional: data.organoJurisdiccional,
      juez: data.juez,
      secretario: data.secretario,
      fechaInicio: new Date(data.fechaInicio),
      montoPretension: data.montoPretension,
      usuarioRegistro: usuarioId,
      partes: data.partes.map((p) => ({
        rol: p.rol,
        documento: DocumentoIdentidad.crear(p.tipoDocumento, p.numeroDocumento),
        nombreCompleto: p.nombreCompleto,
        abogado: p.abogado,
        domicilioProcesal: p.domicilioProcesal,
        casillaElectronica: p.casillaElectronica,
      })),
    });

    await this.repository.insertar(expediente);

    // Publicación in-process tras el commit. Los consumidores externos leen del outbox.
    this.eventBus.publishAll(expediente.extraerEventos());

    return { id: expediente.id, codigo: expediente.codigo.valor };
  }
}
