import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSubstitutionDto {
  @ApiProperty({ example: 'uuid-do-exercicio-substituto' })
  @IsString()
  substituteExerciseId: string;

  @ApiPropertyOptional({ example: 'Exercício mais seguro para lesão no ombro' })
  @IsString()
  @IsOptional()
  reason?: string;
}



