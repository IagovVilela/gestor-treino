import { IsInt, IsNumber, IsOptional, IsString, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class WorkoutExecutionDto {
  @ApiProperty({ example: 'uuid-do-workout-exercise' })
  @IsString()
  workoutExerciseId: string;

  @ApiProperty({ example: 3 })
  @IsInt()
  setsCompleted: number;

  @ApiProperty({ example: 10 })
  @IsInt()
  repsCompleted: number;

  @ApiPropertyOptional({ example: 50.5 })
  @IsNumber()
  @IsOptional()
  weightUsed?: number;

  @ApiPropertyOptional({ example: 7, description: 'RPE de 1 a 10' })
  @IsInt()
  @IsOptional()
  rpe?: number;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  pain?: boolean;

  @ApiPropertyOptional({ example: 'Senti dificuldade nas últimas repetições' })
  @IsString()
  @IsOptional()
  observations?: string;
}







