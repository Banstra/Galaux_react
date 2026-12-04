import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import { CommentStatus } from '@galaux/core-types';
import { UserShortResponseDto } from '../../users/dto/UserShortResponse.dto';

@Exclude()
export class CommentResponseDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: 'Отличный пост!' })
  content: string;

  @Expose()
  @ApiProperty({ enum: CommentStatus, example: CommentStatus.APPROVED })
  status: CommentStatus;

  @Expose()
  @Type(() => UserShortResponseDto)
  @ApiProperty({ type: UserShortResponseDto })
  author: UserShortResponseDto;

  @Expose()
  @ApiProperty({ example: '2026-11-24T09:52:54.256Z' })
  createdAt: Date;

  @Expose()
  @ApiProperty({ example: 3 })
  likesCount: number;

  @Expose()
  @ApiProperty({ example: false })
  isLikedByMe: boolean;
}
