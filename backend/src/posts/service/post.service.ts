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
import { UserRole } from '@galaux/core-types';

@Injectable()
export class PostService {
  constructor(
    @InjectRepository(PostsEntity)
    private postRepo: Repository<PostsEntity>,
    @InjectRepository(PostLikesEntity)
    private likeRepo: Repository<PostLikesEntity>,
    @InjectRepository(PostImagesEntity)
    private postImagesRepo: Repository<PostImagesEntity>,
    @InjectRepository(UsersEntity)
    private userRepo: Repository<UsersEntity>,
    @InjectRepository(ServerOwnersEntity)
    private serverOwnersRepo: Repository<ServerOwnersEntity>,
  ) {}

  async createPost(
    userId: number,
    userRoles: UserRole[],
    createPostDto: CreatePostDto,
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
          throw new ForbiddenException(
            'You do not have permission to post on this server',
          );
        }
      }
      serverId = createPostDto.serverId;
    }

    const post = this.postRepo.create({
      title: createPostDto.title,
      content: createPostDto.content,
      serverId: serverId,
      author,
    });
    await this.postRepo.save(post);

    if (createPostDto.images && createPostDto.images.length > 0) {
      const images = createPostDto.images.map((url, index) =>
        this.postImagesRepo.create({
          post: post,
          imageUrl: url,
          orderIndex: index,
        }),
      );
      await this.postImagesRepo.save(images);
    }
    const savedPost = await this.postRepo.findOne({
      where: { id: post.id },
      relations: {
        postImages: true,
        author: { userCustoms: true },
      },
    });

    if (!savedPost) {
      throw new NotFoundException('Post not found after creation');
    }

    return savedPost;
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
  ): Promise<{ liked: boolean; message: string }> {
    const post = await this.postRepo.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post not found');

    const existingLike = await this.likeRepo.findOne({
      where: { userId, postId },
    });

    if (existingLike) {
      await this.likeRepo.remove(existingLike);
      return { liked: false, message: 'Post unliked' };
    }

    const like = this.likeRepo.create({ userId, postId });
    await this.likeRepo.save(like);

    return { liked: true, message: 'Post liked' };
  }

  async updatePost(
    userId: number,
    postId: number,
    updatePostDto: UpdatePostDto,
  ): Promise<PostsEntity> {
    const post = await this.postRepo.findOne({
      where: { id: postId },
      relations: { author: true, postImages: true },
    });

    if (!post) {
      throw new NotFoundException('Post not found');
    }
  console.log(post);
    if (post.author.id !== userId) {
      throw new ForbiddenException('You can only edit your own posts');
    }

    if (updatePostDto.title !== undefined) post.title = updatePostDto.title;
    if (updatePostDto.content !== undefined)
      post.content = updatePostDto.content;

    await this.postRepo.save(post);

    if (updatePostDto.images !== undefined) {
      if (post.postImages && post.postImages.length > 0) {
        await this.postImagesRepo.remove(post.postImages);
      }

      if (updatePostDto.images.length > 0) {
        const newImages = updatePostDto.images.map((url, index) =>
          this.postImagesRepo.create({
            post: post,
            imageUrl: url,
            orderIndex: index,
          }),
        );
        await this.postImagesRepo.save(newImages);
      }
    }

    const updatedPost = await this.postRepo.findOne({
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
  }

  async deletePost(
    userId: number,
    postId: number,
    userRoles: UserRole[],
  ): Promise<{ message: string }> {
    const post = await this.postRepo.findOne({
      where: { id: postId },
      relations: { author: true },
    });

    if (!post) {
      throw new NotFoundException('Post not found');
    }

    if (post.author.id !== userId && !userRoles.includes(UserRole.ADMIN)) {
      throw new ForbiddenException('You can only delete your own posts');
    }

    await this.postRepo.remove(post);
    return { message: 'Post deleted successfully' };
  }
}
