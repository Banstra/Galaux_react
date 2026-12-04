import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  Request,
  UseGuards,
  DefaultValuePipe,
  ParseIntPipe,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { CommentService } from '../service/comment.service';
import { CreateCommentDto } from '../dto/CreateComment.dto';
import { CommentResponseDto } from '../dto/CommentResponse.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PaginatedCommentResponseDto } from '../dto/PaginatedCommentResponse.dto';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { Request as ExpressRequest } from 'express';
import { UserRole } from '@galaux/core-types';

type AuthenticatedRequest = ExpressRequest & {
  user: { id: number; roles: UserRole[] };
};

@ApiTags('Комментарии')
@Controller('comment')
export class CommentController {
  constructor(private readonly commentService: CommentService) {}

  @Post(':postId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiParam({ name: 'postId', description: 'ID поста', example: 1 })
  @ApiBody({ type: CreateCommentDto })
  @ApiOkResponse({ type: CommentResponseDto })
  async createComment(
    @Request() req: AuthenticatedRequest,
    @Param('postId', ParseIntPipe) postId: number,
    @Body() dto: CreateCommentDto,
  ): Promise<CommentResponseDto> {
    const comment = await this.commentService.createComment(
      req.user.id,
      postId,
      dto,
      {
        actorUserId: req.user.id,
        ipAddress: req.ip ?? null,
        userAgent: req.get('user-agent') ?? null,
      },
    );
    return plainToInstance(CommentResponseDto, comment, {
      excludeExtraneousValues: true,
    });
  }

  @Get('post/:postId')
  @ApiParam({ name: 'postId', description: 'ID поста', example: 1 })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiOkResponse({ type: PaginatedCommentResponseDto })
  async getComments(
    @Param('postId', ParseIntPipe) postId: number,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ): Promise<PaginatedCommentResponseDto> {
    return this.commentService.getCommentsByPost(postId, page, limit);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiParam({ name: 'id', description: 'ID комментария', example: 1 })
  async deleteComment(
    @Request() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) commentId: number,
  ) {
    return this.commentService.deleteComment(
      req.user.id,
      commentId,
      req.user.roles,
      {
        actorUserId: req.user.id,
        ipAddress: req.ip ?? null,
        userAgent: req.get('user-agent') ?? null,
      },
    );
  }
}
