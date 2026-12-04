import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePostDto } from '../dto/CreatePost.dto';
import { UpdatePostDto } from '../dto/UpdatePost.dto';
import { PostsEntity } from '../../typeorm/entities/Posts.entity';
import { PostLikesEntity } from '../../typeorm/entities/PostLikes.entity';
import { PostImagesEntity } from '../../typeorm/entities/PostImages.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { ServerOwnersEntity } from '../../typeorm/entities/ServerOwners.entity';
import { UserAction, UserRole } from '@galaux/core-types';
import { AuditRequestContext, AuditService } from '../../audit/audit.service';

@Injectable()
export class PostService {
  constructor(
    @InjectRepository(PostsEntity)
    private postRepo: Repository<PostsEntity>,
    @InjectRepository(UsersEntity)
    private userRepo: Repository<UsersEntity>,
    @InjectRepository(ServerOwnersEntity)
    private serverOwnersRepo: Repository<ServerOwnersEntity>,
    private auditService: AuditService,
  ) {}

  async createPost(
    userId: number,
    userRoles: UserRole[],
    createPostDto: CreatePostDto,
    context: AuditRequestContext = {},
  ): Promise<PostsEntity> {
    const author = await this.userRepo.findOne({ where: { id: userId } });
    if (!author) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    let serverId: number | null = null;

    if (createPostDto.serverId) {
      if (!userRoles.includes(UserRole.ADMIN)) {
        const ownership = await this.serverOwnersRepo.findOne({
          where: {
            serverId: createPostDto.serverId,
            userId: userId,
          },
        });

        if (!ownership) {
          await this.auditService.record({
            userId,
            action: UserAction.POST_CREATE,
            details: {
              outcome: 'failure',
              reason: 'permission_denied',
              serverId: createPostDto.serverId,
            },
            ...context,
          });
          throw new ForbiddenException(
            'You do not have permission to post on this server',
          );
        }
      }
      serverId = createPostDto.serverId;
    }

    return this.postRepo.manager.transaction(async (manager) => {
      const postRepository = manager.getRepository(PostsEntity);
      const postImagesRepository = manager.getRepository(PostImagesEntity);
      const post = postRepository.create({
        title: createPostDto.title,
        content: createPostDto.content,
        serverId,
        author,
      });
      const savedPost = await postRepository.save(post);

      if (createPostDto.images?.length) {
        const images = createPostDto.images.map((url, index) =>
          postImagesRepository.create({
            post: savedPost,
            imageUrl: url,
            orderIndex: index,
          }),
        );
        await postImagesRepository.save(images);
      }

      await this.auditService.record(
        {
          userId,
          action: UserAction.POST_CREATE,
          details: {
            outcome: 'success',
            postId: savedPost.id,
            serverId,
          },
          ...context,
        },
        manager,
      );

      const postWithRelations = await postRepository.findOne({
        where: { id: savedPost.id },
        relations: {
          postImages: true,
          author: { userCustoms: true },
        },
      });

      if (!postWithRelations) {
        throw new NotFoundException('Post not found after creation');
      }

      return postWithRelations;
    });
  }

  async getFeed(
    page = 1,
    limit = 20,
    currentUserId?: string,
  ): Promise<{ entities: PostsEntity[]; raw: any[] }> {
    const skip = (page - 1) * limit;

    const query = this.postRepo
      .createQueryBuilder('post')
      .leftJoinAndSelect('post.author', 'author')
      .leftJoinAndSelect('author.userCustoms', 'authorCustoms')
      .leftJoinAndSelect('post.postImages', 'images')
      .leftJoin('post.postLikes', 'like')
      .addSelect('COUNT(like.userId)', 'likes_count')
      .orderBy('post.createdAt', 'DESC')
      .skip(skip)
      .take(limit)

      .groupBy('post.id, author.id, authorCustoms.userId, images.id');

    if (currentUserId) {
      query
        .addSelect(
          `EXISTS(SELECT 1 FROM post_likes pl WHERE pl.post_id = post.id AND pl.user_id = :currentUserId)`,
          'is_liked_by_me',
        )
        .setParameter('currentUserId', currentUserId);
    }

    const { entities, raw } = await query.getRawAndEntities();
    return { entities, raw };
  }

  async toggleLike(
    userId: number,
    postId: number,
    context: AuditRequestContext = {},
  ): Promise<{ liked: boolean; message: string }> {
    return this.postRepo.manager.transaction(async (manager) => {
      const postsRepository = manager.getRepository(PostsEntity);
      const likesRepository = manager.getRepository(PostLikesEntity);
      const post = await postsRepository.findOne({
        where: { id: postId },
        relations: { author: true },
      });
      if (!post) throw new NotFoundException('Post not found');

      const existingLike = await likesRepository.findOne({
        where: { userId, postId },
      });
      const liked = !existingLike;

      if (existingLike) {
        await likesRepository.remove(existingLike);
      } else {
        await likesRepository.save(likesRepository.create({ userId, postId }));
      }

      await this.auditService.record(
        {
          userId: post.author.id,
          action: liked ? UserAction.POST_LIKE : UserAction.POST_UNLIKE,
          details: {
            outcome: 'success',
            postId,
          },
          ...context,
        },
        manager,
      );

      return {
        liked,
        message: liked ? 'Post liked' : 'Post unliked',
      };
    });
  }

  async updatePost(
    userId: number,
    postId: number,
    updatePostDto: UpdatePostDto,
    context: AuditRequestContext = {},
  ): Promise<PostsEntity> {
    const changedFields = (['title', 'content', 'images'] as const).filter(
      (field) => updatePostDto[field] !== undefined,
    );

    return this.postRepo.manager.transaction(async (manager) => {
      const postRepository = manager.getRepository(PostsEntity);
      const postImagesRepository = manager.getRepository(PostImagesEntity);
      const post = await postRepository.findOne({
        where: { id: postId },
        relations: { author: true, postImages: true },
      });

      if (!post) {
        throw new NotFoundException('Post not found');
      }
      if (post.author.id !== userId) {
        await this.auditService.record({
          userId: post.author.id,
          action: UserAction.POST_UPDATE,
          details: {
            outcome: 'failure',
            reason: 'permission_denied',
            postId,
          },
          ...context,
        });
        throw new ForbiddenException('You can only edit your own posts');
      }

      if (updatePostDto.title !== undefined) post.title = updatePostDto.title;
      if (updatePostDto.content !== undefined)
        post.content = updatePostDto.content;

      await postRepository.save(post);

      if (updatePostDto.images !== undefined) {
        if (post.postImages?.length) {
          await postImagesRepository.remove(post.postImages);
        }

        if (updatePostDto.images.length > 0) {
          const newImages = updatePostDto.images.map((url, index) =>
            postImagesRepository.create({
              post,
              imageUrl: url,
              orderIndex: index,
            }),
          );
          await postImagesRepository.save(newImages);
        }
      }

      if (changedFields.length > 0) {
        await this.auditService.record(
          {
            userId: post.author.id,
            action: UserAction.POST_UPDATE,
            details: {
              outcome: 'success',
              postId,
              changedFields,
            },
            ...context,
          },
          manager,
        );
      }

      const updatedPost = await postRepository.findOne({
        where: { id: post.id },
        relations: {
          postImages: true,
          author: { userCustoms: true },
        },
      });

      if (!updatedPost) {
        throw new NotFoundException('Post not found after update');
      }

      return updatedPost;
    });
  }

  async deletePost(
    userId: number,
    postId: number,
    userRoles: UserRole[],
    context: AuditRequestContext = {},
  ): Promise<{ message: string }> {
    return this.postRepo.manager.transaction(async (manager) => {
      const postRepository = manager.getRepository(PostsEntity);
      const post = await postRepository.findOne({
        where: { id: postId },
        relations: { author: true },
      });

      if (!post) {
        throw new NotFoundException('Post not found');
      }

      if (post.author.id !== userId && !userRoles.includes(UserRole.ADMIN)) {
        await this.auditService.record({
          userId: post.author.id,
          action: UserAction.POST_DELETE,
          details: {
            outcome: 'failure',
            reason: 'permission_denied',
            postId,
          },
          ...context,
        });
        throw new ForbiddenException('You can only delete your own posts');
      }

      await postRepository.remove(post);
      await this.auditService.record(
        {
          userId: post.author.id,
          action: UserAction.POST_DELETE,
          details: {
            outcome: 'success',
            postId,
            serverId: post.serverId,
          },
          ...context,
        },
        manager,
      );
      return { message: 'Post deleted successfully' };
    });
  }
}
