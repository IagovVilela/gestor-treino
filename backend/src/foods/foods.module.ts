import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../prisma/prisma.module';
import { FoodsService } from './foods.service';
import { FoodsController } from './foods.controller';
import { FoodsRepository } from './foods.repository';
import { ExternalFoodsService } from './external-foods.service';
import { TranslationService } from '../common/services/translation.service';
import { NutritionValidatorService } from './nutrition-validator.service';
import { FoodsSeedService } from './foods-seed.service';

@Module({
  imports: [PrismaModule, ConfigModule],
  controllers: [FoodsController],
  providers: [
    FoodsService,
    FoodsRepository,
    ExternalFoodsService,
    TranslationService,
    NutritionValidatorService,
    FoodsSeedService,
  ],
  exports: [FoodsService, FoodsRepository, ExternalFoodsService],
})
export class FoodsModule {}





