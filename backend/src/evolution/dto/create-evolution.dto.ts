import { IsOptional, IsNumber, IsObject, IsBoolean, IsDateString, IsArray, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateEvolutionDto {
  @ApiPropertyOptional({ example: 75.5, description: 'Peso em kg' })
  @IsNumber()
  @IsOptional()
  @Min(0)
  weight?: number;

  @ApiPropertyOptional({
    example: { arm: 30, chest: 100, waist: 80, hip: 95, thigh: 60, calf: 35 },
    description: 'Medidas corporais em cm',
  })
  @IsObject()
  @IsOptional()
  measurements?: {
    arm?: number;
    chest?: number;
    waist?: number;
    hip?: number;
    thigh?: number;
    calf?: number;
  };

  @ApiPropertyOptional({
    example: ['url1', 'url2'],
    description: 'URLs das fotos de evolução',
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  photos?: string[];

  @ApiPropertyOptional({ example: false, description: 'Privacidade das fotos' })
  @IsBoolean()
  @IsOptional()
  photoPrivacy?: boolean;

  @ApiPropertyOptional({ example: '2024-01-15T10:00:00Z', description: 'Data do registro' })
  @IsDateString()
  @IsOptional()
  recordedAt?: string;
}

