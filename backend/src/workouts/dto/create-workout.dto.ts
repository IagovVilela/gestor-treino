import { IsString, IsOptional, IsArray, IsInt, IsNumber, ValidateNested, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class WorkoutExerciseDto {
  @ApiProperty({ example: 'uuid-do-exercicio' })
  @IsString()
  exerciseId: string;

  @ApiProperty({ example: 3 })
  @IsInt()
  sets: number;

  @ApiProperty({ example: 10 })
  @IsInt()
  reps: number;

  @ApiPropertyOptional({ example: 50.5 })
  @IsNumber()
  @IsOptional()
  weight?: number;

  @ApiPropertyOptional({ example: 60 })
  @IsInt()
  @IsOptional()
  restSeconds?: number;

  @ApiPropertyOptional({ example: 0 })
  @IsInt()
  @IsOptional()
  order?: number;
}

export class WorkoutDayDto {
  @ApiProperty({ example: 'MONDAY', enum: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] })
  @IsEnum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'])
  dayOfWeek: string;

  @ApiPropertyOptional({ example: 'Treino A - Peito e Triceps' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ type: [WorkoutExerciseDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkoutExerciseDto)
  exercises: WorkoutExerciseDto[];
}

export class CreateWorkoutDto {
  @ApiProperty({ example: 'Treino de Hipertrofia - Semana 1' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Treino focado em hipertrofia para iniciantes' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 'uuid-do-aluno' })
  @IsString()
  studentId: string;

  @ApiProperty({ type: [WorkoutDayDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkoutDayDto)
  days: WorkoutDayDto[];
}







