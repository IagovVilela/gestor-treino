import { IsString, IsNumber, IsArray, IsOptional, IsDateString, ValidateNested, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class NutritionPlanDayDto {
  @ApiProperty({ example: 'MONDAY', enum: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] })
  @IsEnum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'])
  dayOfWeek: string;

  @ApiProperty({ example: 2000, description: 'Calorias diárias' })
  @IsNumber()
  dailyCalories: number;

  @ApiProperty({ example: 200, description: 'Carboidratos diários (g)' })
  @IsNumber()
  dailyCarbs: number;

  @ApiProperty({ example: 150, description: 'Proteínas diárias (g)' })
  @IsNumber()
  dailyProteins: number;

  @ApiProperty({ example: 65, description: 'Gorduras diárias (g)' })
  @IsNumber()
  dailyFats: number;
}

export class MealFoodDto {
  @ApiProperty({ example: 'uuid-do-alimento' })
  @IsString()
  foodId: string;

  @ApiProperty({ example: 150, description: 'Quantidade em gramas' })
  @IsNumber()
  quantityInGrams: number;
}

export class MealDto {
  @ApiProperty({ example: 'Café da Manhã' })
  @IsString()
  name: string;

  @ApiProperty({ example: 1, description: 'Ordem da refeição' })
  @IsNumber()
  mealOrder: number;

  @ApiPropertyOptional({ example: '08:00', description: 'Horário da refeição (HH:mm)' })
  @IsString()
  @IsOptional()
  time?: string;

  @ApiPropertyOptional({ example: 'MONDAY', description: 'Dia da semana específico (opcional)' })
  @IsEnum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'])
  @IsOptional()
  dayOfWeek?: string;

  @ApiProperty({ type: [MealFoodDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MealFoodDto)
  foods: MealFoodDto[];
}

export class CreateNutritionPlanDto {
  @ApiPropertyOptional({ example: 'Plano de Hipertrofia - Semana 1' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ example: 'uuid-do-aluno' })
  @IsString()
  studentId: string;

  @ApiProperty({ example: '2024-01-01', description: 'Data de início (ISO string)' })
  @IsDateString()
  startDate: string;

  @ApiPropertyOptional({ example: '2024-12-31', description: 'Data de término (ISO string)' })
  @IsDateString()
  @IsOptional()
  endDate?: string;

  @ApiProperty({ type: [NutritionPlanDayDto], description: 'Metas por dia da semana' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NutritionPlanDayDto)
  planDays: NutritionPlanDayDto[];

  @ApiPropertyOptional({ type: [MealDto], description: 'Refeições prescritas (opcional)' })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MealDto)
  @IsOptional()
  meals?: MealDto[];
}





