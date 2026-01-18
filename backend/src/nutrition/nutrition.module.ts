import { Module, forwardRef } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { FoodsModule } from '../foods/foods.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { NotificationsService } from '../notifications/notifications.service';
import { NutritionPlansService } from './nutrition-plans.service';
import { NutritionPlansController } from './nutrition-plans.controller';
import { NutritionPlansRepository } from './nutrition-plans.repository';
import { FoodConsumptionService } from './food-consumption.service';
import { FoodConsumptionController } from './food-consumption.controller';
import { NutritionAdherenceService } from './nutrition-adherence.service';
import { NutritionAdherenceController } from './nutrition-adherence.controller';

@Module({
  imports: [PrismaModule, FoodsModule, forwardRef(() => NotificationsModule)],
  controllers: [
    NutritionPlansController,
    FoodConsumptionController,
    NutritionAdherenceController,
  ],
  providers: [
    NutritionPlansService,
    NutritionPlansRepository,
    FoodConsumptionService,
    NutritionAdherenceService,
    {
      provide: 'INIT_NUTRITION_NOTIFICATIONS',
      useFactory: (nutritionPlansService: NutritionPlansService, notificationsService: NotificationsService) => {
        nutritionPlansService.setNotificationsService(notificationsService);
        return true;
      },
      inject: [NutritionPlansService, NotificationsService],
    },
  ],
  exports: [
    NutritionPlansService,
    FoodConsumptionService,
    NutritionAdherenceService,
  ],
})
export class NutritionModule {}

