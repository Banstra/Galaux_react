import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import { AdminCommentDto, CommentStatus } from '@galaux/core-types';
import { UserShortResponseDto } from '../../users/dto/UserShortResponse.dto';

@Exclude()
export class AdminCommentResponseDto implements AdminCommentDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: 1 })
  postId: number;

  @Expose()
  @ApiProperty({ example: 'Отличный пост!' })
  content: string;

  @Expose()
  @ApiProperty({ enum: CommentStatus, example: CommentStatus.PENDING })
  status: CommentStatus;

  @Expose()
  @Type(() => UserShortResponseDto)
  @ApiProperty({ type: UserShortResponseDto })
  author: UserShortResponseDto;

  @Expose()
  @ApiProperty({ example: '2026-12-03T10:00:00.000Z' })
  createdAt: string;
}
