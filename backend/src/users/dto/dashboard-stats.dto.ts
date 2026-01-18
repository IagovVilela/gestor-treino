import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class DashboardStatsDto {
  @ApiProperty({ example: 2 })
  workoutsToday: number;

  @ApiProperty({ example: 15 })
  workoutsCompletedThisMonth: number;

  @ApiProperty({ example: 85.5 })
  nutritionAdherenceLastWeek: number;

  @ApiProperty({ example: '+2.5' })
  weightEvolutionLastMonth: string;

  @ApiPropertyOptional({ example: 'Treino de Peito e Tríceps' })
  todayWorkoutName?: string;

  @ApiPropertyOptional({ example: 'uuid-do-treino' })
  todayWorkoutId?: string;

  @ApiProperty({ example: 75.5 })
  currentWeight?: number;
}

