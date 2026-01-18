import { ApiProperty } from '@nestjs/swagger';

export class UploadVideoResponseDto {
  @ApiProperty({ example: '/uploads/videos/exercise-123-abc.mp4' })
  videoUrl: string;

  @ApiProperty({ example: 'exercise-123-abc.mp4' })
  filename: string;
}






