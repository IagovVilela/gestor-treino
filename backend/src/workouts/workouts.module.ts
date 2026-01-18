import { Module, forwardRef } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { WorkoutsService } from './workouts.service';
import { WorkoutsController } from './workouts.controller';
import { WorkoutsRepository } from './workouts.repository';
import { NotificationsModule } from '../notifications/notifications.module';
import { NotificationsService } from '../notifications/notifications.service';

@Module({
  imports: [PrismaModule, forwardRef(() => NotificationsModule)],
  controllers: [WorkoutsController],
  providers: [
    WorkoutsService,
    WorkoutsRepository,
    {
      provide: 'INIT_WORKOUTS_NOTIFICATIONS',
      useFactory: (workoutsService: WorkoutsService, notificationsService: NotificationsService) => {
        workoutsService.setNotificationsService(notificationsService);
        return true;
      },
      inject: [WorkoutsService, NotificationsService],
    },
  ],
  exports: [WorkoutsService, WorkoutsRepository],
})
export class WorkoutsModule {}






