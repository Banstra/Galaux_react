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
import { CommentLikesEntity } from '../../typeorm/entities/CommentLikes.entity';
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

      const createdComment = await commentsRepository.findOne({
        where: { id: savedComment.id },
        relations: {
          author: { userCustoms: true },
        },
      });
      if (!createdComment)
        throw new NotFoundException('Comment not found after creation');

      return Object.assign(createdComment, {
        likesCount: 0,
        isLikedByMe: false,
      });
    });
  }

  async getCommentsByPost(
    postId: number,
    page = 1,
    limit = 20,
    currentUserId?: number,
  ): Promise<PaginatedCommentResponseDto> {
    const postExists = await this.postRepo.exists({ where: { id: postId } });
    if (!postExists) {
      throw new NotFoundException(`Post with ID ${postId} not found`);
    }

    const query = this.commentRepo
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.author', 'author')
      .leftJoinAndSelect('author.userCustoms', 'authorCustoms')
      .leftJoin('comment.commentLikes', 'commentLike')
      .addSelect('COUNT(commentLike.userId)', 'likes_count')
      .where('comment.postId = :postId', { postId })
      .andWhere('comment.status = :status', {
        status: CommentStatus.APPROVED,
      })
      .groupBy('comment.id')
      .addGroupBy('author.id')
      .addGroupBy('authorCustoms.userId')
      .orderBy('comment.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    if (currentUserId !== undefined) {
      query
        .addSelect(
          `EXISTS(SELECT 1 FROM comment_likes cl WHERE cl.comment_id = comment.id AND cl.user_id = :currentUserId)`,
          'is_liked_by_me',
        )
        .setParameter('currentUserId', currentUserId);
    }

    const [{ entities, raw }, total] = await Promise.all([
      query.getRawAndEntities(),
      this.commentRepo.count({
        where: {
          post: { id: postId },
          status: CommentStatus.APPROVED,
        },
      }),
    ]);
    const comments = entities.map((comment, index) =>
      Object.assign(comment, {
        likesCount: Number(raw[index]?.likes_count) || 0,
        isLikedByMe:
          currentUserId !== undefined
            ? Boolean(raw[index]?.is_liked_by_me)
            : false,
      }),
    );

    return plainToInstance(
      PaginatedCommentResponseDto,
      { data: comments, total, page, limit },
      { excludeExtraneousValues: true },
    );
  }

  async toggleLike(
    userId: number,
    commentId: number,
    context: AuditRequestContext = {},
  ): Promise<{ liked: boolean; message: string }> {
    return this.commentRepo.manager.transaction(async (manager) => {
      const commentsRepository = manager.getRepository(CommentsEntity);
      const likesRepository = manager.getRepository(CommentLikesEntity);
      const comment = await commentsRepository.findOne({
        where: { id: commentId, status: CommentStatus.APPROVED },
        relations: { author: true },
      });
      if (!comment) throw new NotFoundException('Comment not found');

      const existingLike = await likesRepository.findOne({
        where: { userId, commentId },
      });
      const liked = !existingLike;

      if (existingLike) {
        await likesRepository.remove(existingLike);
      } else {
        await likesRepository.save(
          likesRepository.create({ userId, commentId }),
        );
      }

      await this.auditService.record(
        {
          userId: comment.author.id,
          action: liked ? UserAction.COMMENT_LIKE : UserAction.COMMENT_UNLIKE,
          details: {
            outcome: 'success',
            commentId,
            postId: comment.postId,
          },
          ...context,
        },
        manager,
      );

      return {
        liked,
        message: liked ? 'Comment liked' : 'Comment unliked',
      };
    });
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
