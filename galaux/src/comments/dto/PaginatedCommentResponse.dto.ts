import { ApiProperty } from '@nestjs/swagger';
import { CommentResponseDto } from './CommentResponse.dto';
import { Expose, Type } from 'class-transformer';

export class PaginatedCommentResponseDto {
  @Expose()
  @Type(() => CommentResponseDto)
  @ApiProperty({ type: [CommentResponseDto] })
  data: CommentResponseDto[];

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;
}
