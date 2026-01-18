import { IsString, IsNotEmpty, IsEnum, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export enum EntityType {
  EXERCISE = 'EXERCISE',
  WORKOUT = 'WORKOUT',
  NUTRITION_PLAN = 'NUTRITION_PLAN',
}

// Re-export para facilitar uso
export { EntityType as CommentEntityType };

export class CreateCommentDto {
  @ApiProperty({ enum: EntityType, example: 'EXERCISE', description: 'Tipo da entidade' })
  @IsEnum(EntityType)
  @IsNotEmpty()
  entityType: EntityType;

  @ApiProperty({ example: 'uuid-da-entidade', description: 'ID da entidade' })
  @IsUUID()
  @IsNotEmpty()
  entityId: string;

  @ApiProperty({ example: 'Excelente exercício!', description: 'Conteúdo do comentário' })
  @IsString()
  @IsNotEmpty()
  content: string;
}

