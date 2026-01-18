import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { NotificationType } from '@prisma/client';

export class NotificationResponseDto {
  @ApiProperty({ example: 'uuid-da-notificacao' })
  id: string;

  @ApiProperty({ example: 'uuid-do-usuario' })
  userId: string;

  @ApiProperty({ example: 'MESSAGE', enum: NotificationType })
  type: NotificationType;

  @ApiProperty({ example: 'Nova Mensagem' })
  title: string;

  @ApiProperty({ example: 'Você recebeu uma nova mensagem de João' })
  message: string;

  @ApiPropertyOptional({ example: '2024-01-15T10:00:00Z' })
  readAt?: Date;

  @ApiProperty({ example: '2024-01-15T09:58:00Z' })
  createdAt: Date;
}



