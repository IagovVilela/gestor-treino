import { IsInt, IsOptional, IsString, IsBoolean, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class WorkoutFeedbackDto {
  @ApiProperty({ example: 7, description: 'RPE geral do treino (1-10)' })
  @IsInt()
  overallRpe: number;

  @ApiProperty({ example: 6, description: 'Dificuldade do treino (1-10)' })
  @IsInt()
  difficulty: number;

  @ApiPropertyOptional({ example: false })
  @IsBoolean()
  @IsOptional()
  pain?: boolean;

  @ApiPropertyOptional({ example: ['ombros', 'costas'], description: 'Áreas com dor' })
  @IsArray()
  @IsOptional()
  painAreas?: string[];

  @ApiPropertyOptional({ example: 7, description: 'Nível de energia (1-10)' })
  @IsInt()
  @IsOptional()
  energy?: number;

  @ApiPropertyOptional({ example: 8, description: 'Motivação (1-10)' })
  @IsInt()
  @IsOptional()
  motivation?: number;

  @ApiPropertyOptional({ example: 'Treino foi bom, mas senti dificuldade no último exercício' })
  @IsString()
  @IsOptional()
  observations?: string;
}




