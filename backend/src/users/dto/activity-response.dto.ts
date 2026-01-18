import { ApiProperty } from '@nestjs/swagger';

export class ActivityResponseDto {
  @ApiProperty({ example: 'uuid-da-atividade' })
  id: string;

  @ApiProperty({ example: 'WORKOUT_EXECUTION', enum: ['WORKOUT_EXECUTION', 'FOOD_CONSUMPTION', 'PHYSICAL_EVOLUTION', 'WORKOUT_FEEDBACK', 'MESSAGE', 'COMMENT'] })
  type: string;

  @ApiProperty({ example: 'Treino executado' })
  title: string;

  @ApiProperty({ example: 'Você executou o treino A - Peito e Tríceps' })
  description: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  createdAt: Date;

  @ApiProperty({ example: '/workouts/123', required: false })
  link?: string;

  @ApiProperty({ example: 'Dumbbell', required: false })
  icon?: string;
}



