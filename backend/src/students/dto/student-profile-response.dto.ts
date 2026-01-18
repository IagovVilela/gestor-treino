import { ApiProperty } from '@nestjs/swagger';
import { Gender, Objective } from '@prisma/client';

export class StudentProfileResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  userId: string;

  @ApiProperty({ required: false })
  personalTrainerId?: string;

  @ApiProperty({ required: false })
  birthDate?: Date;

  @ApiProperty({ required: false })
  height?: number;

  @ApiProperty({ enum: Gender, required: false })
  gender?: Gender;

  @ApiProperty({ enum: Objective, required: false })
  objective?: Objective;

  @ApiProperty({ required: false, type: [String] })
  injuries?: string[];

  @ApiProperty({ required: false, type: [String] })
  dietaryRestrictions?: string[];

  @ApiProperty({ required: false, type: [String] })
  preferences?: string[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}








