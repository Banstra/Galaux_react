import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { CommentStatus, UserAction, UserRole } from '@galaux/core-types';
import { CommentsEntity } from '../../typeorm/entities/Comments.entity';
import { PostsEntity } from '../../typeorm/entities/Posts.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { CreateCommentDto } from '../dto/CreateComment.dto';
import { PaginatedCommentResponseDto } from '../dto/PaginatedCommentResponse.dto';
import { AuditRequestContext, AuditService } from '../../audit/audit.service';

@Injectable()
export class CommentService {
  constructor(
    @InjectRepository(CommentsEntity)
    private commentRepo: Repository<CommentsEntity>,
    @InjectRepository(PostsEntity)
    private postRepo: Repository<PostsEntity>,
    private auditService: AuditService,
  ) {}

  async createComment(
    userId: number,
    postId: number,
    dto: CreateCommentDto,
    context: AuditRequestContext = {},
  ) {
    return this.commentRepo.manager.transaction(async (manager) => {
      const commentsRepository = manager.getRepository(CommentsEntity);
      const postsRepository = manager.getRepository(PostsEntity);
      const usersRepository = manager.getRepository(UsersEntity);
      const post = await postsRepository.findOne({ where: { id: postId } });
      if (!post)
        throw new NotFoundException(`Post with ID ${postId} not found`);

      const author = await usersRepository.findOne({ where: { id: userId } });
      if (!author)
        throw new NotFoundException(`User with ID ${userId} not found`);

      const comment = commentsRepository.create({
        content: dto.content,
        post,
        author,
        status: CommentStatus.PENDING,
      });
      const savedComment = await commentsRepository.save(comment);

      await this.auditService.record(
        {
          userId,
          action: UserAction.COMMENT_CREATE,
          details: {
            outcome: 'success',
            commentId: savedComment.id,
            postId,
          },
          ...context,
        },
        manager,
      );

      return commentsRepository.findOne({
        where: { id: savedComment.id },
        relations: {
          author: { userCustoms: true },
        },
      });
    });
  }

  async getCommentsByPost(
    postId: number,
    page = 1,
    limit = 20,
  ): Promise<PaginatedCommentResponseDto> {
    const postExists = await this.postRepo.exists({ where: { id: postId } });
    if (!postExists) {
      throw new NotFoundException(`Post with ID ${postId} not found`);
    }

    const [comments, total] = await this.commentRepo.findAndCount({
      where: {
        post: { id: postId },
        status: CommentStatus.APPROVED,
      },
      relations: {
        author: { userCustoms: true },
      },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return plainToInstance(
      PaginatedCommentResponseDto,
      { data: comments, total, page, limit },
      { excludeExtraneousValues: true },
    );
  }

  async deleteComment(
    userId: number,
    commentId: number,
    userRoles: UserRole[],
    context: AuditRequestContext = {},
  ) {
    return this.commentRepo.manager.transaction(async (manager) => {
      const commentsRepository = manager.getRepository(CommentsEntity);
      const comment = await commentsRepository.findOne({
        where: { id: commentId },
        relations: { author: true },
      });

      if (!comment) throw new NotFoundException('Comment not found');
      if (comment.author.id !== userId && !userRoles.includes(UserRole.ADMIN)) {
        await this.auditService.record({
          userId: comment.author.id,
          action: UserAction.COMMENT_DELETE,
          details: {
            outcome: 'failure',
            reason: 'permission_denied',
            commentId,
            postId: comment.postId,
          },
          ...context,
        });
        throw new ForbiddenException('You can only delete your own comments');
      }

      await commentsRepository.remove(comment);
      await this.auditService.record(
        {
          userId: comment.author.id,
          action: UserAction.COMMENT_DELETE,
          details: {
            outcome: 'success',
            commentId,
            postId: comment.postId,
          },
          ...context,
        },
        manager,
      );
      return { success: true, message: 'Comment deleted' };
    });
  }
}
