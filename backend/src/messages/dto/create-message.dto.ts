import { IsString, IsNotEmpty, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateMessageDto {
  @ApiProperty({ example: 'uuid-do-receptor', description: 'ID do usuário que receberá a mensagem' })
  @IsUUID()
  @IsNotEmpty()
  receiverId: string;

  @ApiProperty({ example: 'Olá! Como está o treino?', description: 'Conteúdo da mensagem' })
  @IsString()
  @IsNotEmpty()
  content: string;
}



