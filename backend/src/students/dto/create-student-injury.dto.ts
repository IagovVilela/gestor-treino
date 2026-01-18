import {
  IsEnum,
  IsString,
  IsOptional,
  IsObject,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InjuryType, Severity } from '@prisma/client';

export class CreateStudentInjuryDto {
  @ApiProperty({ enum: InjuryType })
  @IsEnum(InjuryType)
  injuryType: InjuryType;

  @ApiProperty({ example: 'Joelho direito' })
  @IsString()
  bodyPart: string;

  @ApiPropertyOptional({ example: 'Lesão no ligamento cruzado anterior' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ enum: Severity })
  @IsEnum(Severity)
  severity: Severity;

  @ApiPropertyOptional({
    example: { exercises: ['Agachamento profundo', 'Leg press'], notes: 'Evitar carga excessiva' },
    description: 'JSON object with exercise restrictions',
  })
  @IsObject()
  @IsOptional()
  restrictions?: Record<string, any>;
}








