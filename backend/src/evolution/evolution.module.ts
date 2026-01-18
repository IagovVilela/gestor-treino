import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { EvolutionController } from './evolution.controller';
import { EvolutionService } from './evolution.service';
import { EvolutionRepository } from './evolution.repository';

@Module({
  imports: [PrismaModule],
  controllers: [EvolutionController],
  providers: [EvolutionService, EvolutionRepository],
  exports: [EvolutionService, EvolutionRepository],
})
export class EvolutionModule {}



