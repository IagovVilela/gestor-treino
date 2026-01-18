import { ApiProperty } from '@nestjs/swagger';
import { EntityType } from './create-comment.dto';

export class CommentResponseDto {
  @ApiProperty({ example: 'uuid-do-comentario' })
  id: string;

  @ApiProperty({ example: 'uuid-do-usuario' })
  userId: string;

  @ApiProperty({ enum: EntityType, example: 'EXERCISE' })
  entityType: EntityType;

  @ApiProperty({ example: 'uuid-da-entidade' })
  entityId: string;

  @ApiProperty({ example: 'Excelente exercício!' })
  content: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  updatedAt: Date;

  @ApiProperty({ required: false })
  user?: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
  };
}



