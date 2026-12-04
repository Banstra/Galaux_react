import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
  Query,
  Delete,
  Patch,
  DefaultValuePipe,
  ParseIntPipe,
} from '@nestjs/common';
import { CreatePostDto } from '../dto/CreatePost.dto';
import { PostService } from '../service/post.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { PostResponseDto } from '../dto/PostResponse.dto';
import { UpdatePostDto } from '../dto/UpdatePost.dto';
import { LikeResponseDto } from '../dto/LikeResponse.dto';
import { plainToInstance } from 'class-transformer';
import type { Request as ExpressRequest } from 'express';
import { UserRole } from '@galaux/core-types';

type AuthenticatedRequest = ExpressRequest & {
  user: { id: number; roles: UserRole[] };
};

@ApiTags('Посты')
@Controller('post')
export class PostController {
  constructor(private readonly postsService: PostService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiBody({ type: CreatePostDto })
  @ApiOkResponse({ type: PostResponseDto })
  async create(
    @Request() req: AuthenticatedRequest,
    @Body() createPostDto: CreatePostDto,
  ): Promise<PostResponseDto> {
    const post = await this.postsService.createPost(
      req.user.id,
      req.user.roles,
      createPostDto,
      {
        actorUserId: req.user.id,
        ipAddress: req.ip ?? null,
        userAgent: req.get('user-agent') ?? null,
      },
    );

    return plainToInstance(
      PostResponseDto,
      {
        ...post,
        images: post.postImages,
        likesCount: 0,
        isLikedByMe: false,
      },
      { excludeExtraneousValues: true },
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiOkResponse({ type: [PostResponseDto] })
  async getFeed(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Request() req: any,
  ): Promise<PostResponseDto[]> {
    const currentUserId = req.user?.id;

    const { entities, raw } = await this.postsService.getFeed(
      page,
      limit,
      currentUserId,
    );
    return entities.map((post, index) => {
      const r = raw[index];
      return plainToInstance(
        PostResponseDto,
        {
          ...post,
          images: post.postImages,
          likesCount: Number(r?.likes_count) || 0,
          isLikedByMe: currentUserId ? Boolean(r?.is_liked_by_me) : false,
        },
        { excludeExtraneousValues: true },
      );
    });
  }

  @Post(':id/like')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: LikeResponseDto })
  async toggleLike(
    @Request() req: AuthenticatedRequest,
    @Param('id') postId: number,
  ): Promise<LikeResponseDto> {
    const result = await this.postsService.toggleLike(req.user.id, postId, {
      actorUserId: req.user.id,
      ipAddress: req.ip ?? null,
      userAgent: req.get('user-agent') ?? null,
    });
    return plainToInstance(LikeResponseDto, result, {
      excludeExtraneousValues: true,
    });
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiBody({ type: UpdatePostDto })
  @ApiOkResponse({ type: PostResponseDto })
  async updatePost(
    @Request() req: AuthenticatedRequest,
    @Param('id') postId: number,
    @Body() updatePostDto: UpdatePostDto,
  ): Promise<PostResponseDto> {
    const post = await this.postsService.updatePost(
      req.user.id,
      postId,
      updatePostDto,
      {
        actorUserId: req.user.id,
        ipAddress: req.ip ?? null,
        userAgent: req.get('user-agent') ?? null,
      },
    );

    return plainToInstance(
      PostResponseDto,
      {
        ...post,
        images: post.postImages,
        likesCount: 0,
        isLikedByMe: false,
      },
      { excludeExtraneousValues: true },
    );
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  async deletePost(
    @Request() req: AuthenticatedRequest,
    @Param('id') postId: number,
  ) {
    return this.postsService.deletePost(req.user.id, postId, req.user.roles, {
      actorUserId: req.user.id,
      ipAddress: req.ip ?? null,
      userAgent: req.get('user-agent') ?? null,
    });
  }
}
