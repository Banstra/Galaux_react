import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PostController } from './controller/post.controller';
import { PostService } from './service/post.service';
import { PostsEntity } from '../typeorm/entities/Posts.entity';
import { PostLikesEntity } from '../typeorm/entities/PostLikes.entity';
import { PostImagesEntity } from '../typeorm/entities/PostImages.entity';
import { UsersEntity } from '../typeorm/entities/Users.entity';
import { ServerOwnersEntity } from '../typeorm/entities/ServerOwners.entity';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    AuditModule,
    TypeOrmModule.forFeature([
      PostsEntity,
      PostLikesEntity,
      PostImagesEntity,
      UsersEntity,
      ServerOwnersEntity,
    ]),
  ],
  controllers: [PostController],
  providers: [PostService],
  exports: [PostService],
})
export class PostModule {}
