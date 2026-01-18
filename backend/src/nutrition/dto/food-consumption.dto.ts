import { IsString, IsNumber, IsOptional, IsBoolean, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateFoodConsumptionDto {
  @ApiProperty({ example: 'uuid-do-alimento' })
  @IsString()
  foodId: string;

  @ApiProperty({ example: 150, description: 'Quantidade consumida em gramas' })
  @IsNumber()
  quantityInGrams: number;

  @ApiPropertyOptional({ example: 'uuid-do-meal', description: 'ID da refeição prescrita (se aplicável)' })
  @IsString()
  @IsOptional()
  mealId?: string;

  @ApiPropertyOptional({ example: '2024-01-15T12:00:00Z', description: 'Data e hora do consumo' })
  @IsDateString()
  @IsOptional()
  consumedAt?: string;

  @ApiPropertyOptional({ example: false, description: 'É um alimento extra (fora do plano)?' })
  @IsBoolean()
  @IsOptional()
  isExtra?: boolean;

  @ApiPropertyOptional({ example: false, description: 'É uma refeição livre?' })
  @IsBoolean()
  @IsOptional()
  isFreeMeal?: boolean;

  @ApiPropertyOptional({ example: 'uuid-do-alimento-substituido', description: 'ID do alimento substituído' })
  @IsString()
  @IsOptional()
  replacedFoodId?: string;
}







