import { IsString, IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CalculateMacrosDto {
  @ApiProperty({ example: 'uuid-do-alimento' })
  @IsString()
  foodId: string;

  @ApiProperty({ example: 150, description: 'Quantidade em gramas' })
  @IsNumber()
  @Min(0)
  quantityInGrams: number;
}







