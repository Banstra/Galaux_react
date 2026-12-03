import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { CommentStatus, UserRole } from '@galaux/core-types';
import { CommentsEntity } from '../../typeorm/entities/Comments.entity';
import { PostsEntity } from '../../typeorm/entities/Posts.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { CreateCommentDto } from '../dto/CreateComment.dto';
import { PaginatedCommentResponseDto } from '../dto/PaginatedCommentResponse.dto';

@Injectable()
export class CommentService {
  constructor(
    @InjectRepository(CommentsEntity)
    private commentRepo: Repository<CommentsEntity>,
    @InjectRepository(PostsEntity)
    private postRepo: Repository<PostsEntity>,
    @InjectRepository(UsersEntity)
    private userRepo: Repository<UsersEntity>,
  ) {}

  async createComment(userId: number, postId: number, dto: CreateCommentDto) {
    const post = await this.postRepo.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException(`Post with ID ${postId} not found`);

    const author = await this.userRepo.findOne({ where: { id: userId } });
    if (!author)
      throw new NotFoundException(`User with ID ${userId} not found`);

    const comment = this.commentRepo.create({
      content: dto.content,
      post,
      author,
      status: CommentStatus.PENDING,
    });

    const savedComment = await this.commentRepo.save(comment);

    return this.commentRepo.findOne({
      where: { id: savedComment.id },
      relations: {
        author: { userCustoms: true },
      },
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
  ) {
    const comment = await this.commentRepo.findOne({
      where: { id: commentId },
      relations: { author: true },
    });

    if (!comment) throw new NotFoundException('Comment not found');
    if (
      comment.author.id !== userId &&
      !userRoles.includes(UserRole.ADMIN)
    ) {
      throw new ForbiddenException('You can only delete your own comments');
    }

    await this.commentRepo.remove(comment);
    return { success: true, message: 'Comment deleted' };
  }
}
