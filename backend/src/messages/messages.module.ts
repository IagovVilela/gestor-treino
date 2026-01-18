import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { MessagesRepository } from './messages.repository';
import { MessagesGateway } from './messages.gateway';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'your-secret-key',
    }),
  ],
  controllers: [MessagesController],
  providers: [
    MessagesService,
    MessagesRepository,
    MessagesGateway,
    {
      provide: 'INIT_GATEWAY',
      useFactory: (service: MessagesService, gateway: MessagesGateway) => {
        service.setGateway(gateway);
        return true;
      },
      inject: [MessagesService, MessagesGateway],
    },
  ],
  exports: [MessagesService, MessagesGateway],
})
export class MessagesModule {}

