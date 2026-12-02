import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class LikeResponseDto {
  @Expose()
  @ApiProperty({ example: true })
  liked: boolean;

  @Expose()
  @ApiProperty({ example: 'Post liked' })
  message: string;
}
