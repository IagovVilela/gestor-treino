import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class EvolutionResponseDto {
  @ApiProperty({ example: 'uuid' })
  id: string;

  @ApiProperty({ example: 'uuid' })
  studentId: string;

  @ApiPropertyOptional({ example: 75.5 })
  weight?: number;

  @ApiPropertyOptional({
    example: { arm: 30, chest: 100, waist: 80, hip: 95, thigh: 60, calf: 35 },
  })
  measurements?: {
    arm?: number;
    chest?: number;
    waist?: number;
    hip?: number;
    thigh?: number;
    calf?: number;
  };

  @ApiPropertyOptional({ example: ['/uploads/evolution-photos/photo1.jpg'] })
  photos?: string[];

  @ApiProperty({ example: false })
  photoPrivacy: boolean;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  recordedAt: Date;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  updatedAt: Date;
}



