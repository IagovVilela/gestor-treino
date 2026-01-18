import {
  IsEnum,
  IsString,
  IsOptional,
  IsObject,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { InjuryType, Severity } from '@prisma/client';

export class UpdateStudentInjuryDto {
  @ApiPropertyOptional({ enum: InjuryType })
  @IsEnum(InjuryType)
  @IsOptional()
  injuryType?: InjuryType;

  @ApiPropertyOptional({ example: 'Joelho direito' })
  @IsString()
  @IsOptional()
  bodyPart?: string;

  @ApiPropertyOptional({ example: 'Lesão no ligamento cruzado anterior' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: Severity })
  @IsEnum(Severity)
  @IsOptional()
  severity?: Severity;

  @ApiPropertyOptional({
    example: { exercises: ['Agachamento profundo'], notes: 'Evitar carga excessiva' },
  })
  @IsObject()
  @IsOptional()
  restrictions?: Record<string, any>;
}








