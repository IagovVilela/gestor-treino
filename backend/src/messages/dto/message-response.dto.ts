import { ApiProperty } from '@nestjs/swagger';

export class MessageResponseDto {
  @ApiProperty({ example: 'uuid-da-mensagem' })
  id: string;

  @ApiProperty({ example: 'uuid-do-remetente' })
  senderId: string;

  @ApiProperty({ example: 'uuid-do-receptor' })
  receiverId: string;

  @ApiProperty({ example: 'Olá! Como está o treino?' })
  content: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z', required: false })
  readAt?: Date;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  createdAt: Date;

  @ApiProperty({ required: false })
  sender?: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };

  @ApiProperty({ required: false })
  receiver?: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
}



