import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class WgerMuscleDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;

  @ApiProperty()
  name_en: string;

  @ApiProperty()
  is_front: boolean;
}

export class WgerEquipmentDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;
}

export class WgerCategoryDto {
  @ApiProperty()
  id: number;

  @ApiProperty()
  name: string;
}

export class WgerExerciseDto {
  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  description?: string;

  @ApiProperty({ type: [String] })
  targetMuscles: string[];

  @ApiPropertyOptional()
  equipment?: string;

  @ApiProperty()
  level: string;

  @ApiPropertyOptional()
  videoUrl?: string;

  @ApiPropertyOptional({ type: [String] })
  images?: string[];

  @ApiProperty()
  wgerId: number;
}







