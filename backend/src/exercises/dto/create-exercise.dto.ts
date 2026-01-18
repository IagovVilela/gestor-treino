import { IsString, IsOptional, IsArray, IsObject, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateExerciseDto {
  @ApiProperty({ example: 'Supino Reto' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Exercício para desenvolvimento do peitoral' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: '{"movement": "horizontal", "plane": "sagittal"}' })
  @IsObject()
  @IsOptional()
  biomechanics?: Record<string, any>;

  @ApiProperty({ example: '["peitoral", "triceps", "ombro anterior"]' })
  @IsArray()
  targetMuscles: string[];

  @ApiPropertyOptional({ example: 'barra' })
  @IsString()
  @IsOptional()
  equipment?: string;

  @ApiProperty({ example: 'iniciante', enum: ['iniciante', 'intermediario', 'avancado'] })
  @IsString()
  @IsEnum(['iniciante', 'intermediario', 'avancado'])
  level: string;

  @ApiPropertyOptional({ 
    example: 'força', 
    enum: ['força', 'hipertrofia', 'cardio', 'mobilidade', 'equilíbrio', 'alongamento', 'pliometria', 'reabilitação'],
    description: 'Categoria do exercício'
  })
  @IsString()
  @IsEnum(['força', 'hipertrofia', 'cardio', 'mobilidade', 'equilíbrio', 'alongamento', 'pliometria', 'reabilitação'])
  @IsOptional()
  category?: string;

  @ApiPropertyOptional({ example: 'https://youtube.com/watch?v=...' })
  @IsString()
  @IsOptional()
  videoUrl?: string;

  @ApiPropertyOptional({ example: '["https://wger.de/media/exercise-images/123.jpg"]' })
  @IsArray()
  @IsOptional()
  images?: string[];

  @ApiPropertyOptional({ example: '["Arquear muito as costas", "Não controlar a descida"]' })
  @IsArray()
  @IsOptional()
  commonMistakes?: string[];

  @ApiPropertyOptional({ example: '["ombro", "cotovelo"]' })
  @IsArray()
  @IsOptional()
  contraindications?: string[];

  @ApiPropertyOptional({ example: '0002' })
  @IsString()
  @IsOptional()
  exercisedbId?: string;
}

