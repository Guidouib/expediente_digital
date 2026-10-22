import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ExpedientesModule } from './modules/expedientes/expedientes.module';
import { PrismaModule } from './shared/prisma/prisma.module';

@Module({
  imports: [CqrsModule.forRoot(), PrismaModule, ExpedientesModule],
})
export class AppModule {}
