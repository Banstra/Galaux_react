import { ApiProperty } from '@nestjs/swagger';
import * as coreTypes from '@galaux/core-types';

export class PostResponseDto implements coreTypes.PostDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 1 })
  serverId: number;

  @ApiProperty({
    type: 'object',
    properties: {
      id: { type: 'number', example: 1 },
      username: { type: 'string', example: 'Steve' },
      displayName: { type: 'string', example: 'Steve_Miner', nullable: true },
      avatarUrl: { type: 'string', example: 'https://...', nullable: true },
      isOnline: { type: 'boolean', example: true },
    },
  })
  author: coreTypes.UserShortDto;

  @ApiProperty({ example: 'Мой первый пост' })
  title: string;

  @ApiProperty({ example: '**Привет!** Это пост.' })
  content: string;

  @ApiProperty({
    type: 'array',
    items: {
      type: 'object',
      properties: {
        id: { type: 'number' },
        imageUrl: { type: 'string' },
        orderIndex: { type: 'number' },
      },
    },
  })
  images: coreTypes.PostImageDto[];

  @ApiProperty({ example: '2026-12-01T10:00:00Z' })
  createdAt: string;

  @ApiProperty({ example: 10 })
  likesCount: number;

  @ApiProperty({ example: false })
  isLikedByMe: boolean;
}
