import { IsString, IsNumber, IsOptional, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateFoodDto {
  @ApiProperty({ example: 'Frango Grelhado' })
  @IsString()
  name: string;

  @ApiProperty({ example: 165, description: 'Calorias por 100g' })
  @IsNumber()
  @Min(0)
  caloriesPer100g: number;

  @ApiProperty({ example: 0, description: 'Carboidratos por 100g' })
  @IsNumber()
  @Min(0)
  carbsPer100g: number;

  @ApiProperty({ example: 31, description: 'Proteínas por 100g' })
  @IsNumber()
  @Min(0)
  proteinsPer100g: number;

  @ApiProperty({ example: 3.6, description: 'Gorduras por 100g' })
  @IsNumber()
  @Min(0)
  fatsPer100g: number;

  @ApiPropertyOptional({ example: 0, description: 'Fibras por 100g' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  fibersPer100g?: number;

  @ApiPropertyOptional({ example: 'g', description: 'Unidade de medida' })
  @IsString()
  @IsOptional()
  unit?: string;
}







