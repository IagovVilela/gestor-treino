import {
  IsOptional,
  IsDateString,
  IsNumber,
  IsEnum,
  IsString,
  IsArray,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Gender, Objective } from '@prisma/client';

export class UpdateStudentProfileDto {
  @ApiPropertyOptional({ example: '1990-01-15' })
  @IsDateString()
  @IsOptional()
  birthDate?: string;

  @ApiPropertyOptional({ example: 175.5 })
  @IsNumber()
  @IsOptional()
  height?: number;

  @ApiPropertyOptional({ enum: Gender })
  @IsEnum(Gender)
  @IsOptional()
  gender?: Gender;

  @ApiPropertyOptional({ enum: Objective })
  @IsEnum(Objective)
  @IsOptional()
  objective?: Objective;

  @ApiPropertyOptional({
    example: ['Lactose intolerance', 'Gluten free'],
    description: 'Array of dietary restrictions',
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  dietaryRestrictions?: string[];

  @ApiPropertyOptional({
    example: ['Prefers chicken over beef', 'Likes vegetables'],
    description: 'Array of food preferences',
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  preferences?: string[];
}








