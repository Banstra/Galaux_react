import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { PostImageDto } from '@galaux/core-types';

@Exclude()
export class PostImageResponseDto implements PostImageDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: 'https://example.com/image.png' })
  imageUrl: string;

  @Expose()
  @ApiProperty({ example: 0 })
  orderIndex: number;
}
