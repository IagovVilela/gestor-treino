import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { ExercisesService } from './exercises.service';
import { ExercisesController } from './exercises.controller';
import { ExercisesRepository } from './exercises.repository';
import { ExerciseDBService } from './exercisedb.service';
import { YouTubeService } from './youtube.service';
import { TranslationService } from '../common/services/translation.service';

@Module({
  imports: [PrismaModule],
  controllers: [ExercisesController],
  providers: [ExercisesService, ExercisesRepository, ExerciseDBService, YouTubeService, TranslationService],
  exports: [ExercisesService, ExercisesRepository, ExerciseDBService, YouTubeService, TranslationService],
})
export class ExercisesModule {}

