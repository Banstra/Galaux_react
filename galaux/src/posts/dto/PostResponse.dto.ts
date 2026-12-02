import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import * as coreTypes from '@galaux/core-types';
import { UserShortResponseDto } from '../../users/dto/UserShortResponse.dto';
import { PostDto } from '@galaux/core-types';
import { PostImageResponseDto } from './PostImageResponse.dto';

@Exclude()
export class PostResponseDto implements PostDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: 1, nullable: true })
  serverId: number | null;

  @Expose()
  @Type(() => UserShortResponseDto)
  @ApiProperty({ type: UserShortResponseDto })
  author: UserShortResponseDto;

  @Expose()
  @ApiProperty({ example: 'Мой первый пост' })
  title: string;

  @Expose()
  @ApiProperty({ example: '**Привет!** Это пост.' })
  content: string;

  @Expose()
  @Type(() => PostImageResponseDto)
  @ApiProperty({ type: [PostImageResponseDto] })
  images: PostImageResponseDto[];

  @Expose()
  @ApiProperty({ example: '2026-12-01T10:00:00Z' })
  createdAt: string;

  @Expose()
  @ApiProperty({ example: 10 })
  likesCount: number;

  @Expose()
  @ApiProperty({ example: false })
  isLikedByMe: boolean;
}
