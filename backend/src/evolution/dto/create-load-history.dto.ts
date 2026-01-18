import { IsString, IsNumber, IsOptional, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLoadHistoryDto {
  @ApiProperty({ example: 'uuid-do-exercicio', description: 'ID do exercício' })
  @IsString()
  exerciseId: string;

  @ApiProperty({ example: 80.5, description: 'Peso utilizado em kg' })
  @IsNumber()
  @Min(0)
  weight: number;

  @ApiProperty({ example: 3, description: 'Número de séries' })
  @IsNumber()
  @Min(1)
  sets: number;

  @ApiProperty({ example: 10, description: 'Número de repetições' })
  @IsNumber()
  @Min(1)
  reps: number;

  @ApiPropertyOptional({ example: '2024-01-15T10:00:00Z', description: 'Data do registro' })
  @IsString()
  @IsOptional()
  recordedAt?: string;
}



