import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PersonalDashboardStatsDto {
  @ApiProperty({ example: 12 })
  totalStudents: number;

  @ApiProperty({ example: 8 })
  activeWorkouts: number;

  @ApiProperty({ example: 10 })
  activeNutritionPlans: number;

  @ApiProperty({ example: 78.5 })
  averageAdherenceRate: number;

  @ApiPropertyOptional({ example: 3 })
  studentsWithLowAdherence?: number;

  @ApiPropertyOptional({ example: 5 })
  pendingFeedbacks?: number;
}



