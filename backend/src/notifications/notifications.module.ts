import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationsAutomaticService } from './notifications-automatic.service';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'your-secret-key',
    }),
  ],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    NotificationsRepository,
    NotificationsGateway,
    NotificationsAutomaticService,
    {
      provide: 'INIT_NOTIFICATIONS_GATEWAY',
      useFactory: (service: NotificationsService, gateway: NotificationsGateway) => {
        service.setGateway(gateway);
        return true;
      },
      inject: [NotificationsService, NotificationsGateway],
    },
  ],
  exports: [NotificationsService, NotificationsGateway],
})
export class NotificationsModule {}


