import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommentController } from './controller/comment.controller';
import { CommentService } from './service/comment.service';
import { CommentsEntity } from '../typeorm/entities/Comments.entity';
import { PostsEntity } from '../typeorm/entities/Posts.entity';
import { UsersEntity } from '../typeorm/entities/Users.entity';
import { AuditModule } from '../audit/audit.module';
import { CommentLikesEntity } from '../typeorm/entities/CommentLikes.entity';

@Module({
  imports: [
    AuditModule,
    TypeOrmModule.forFeature([
      CommentsEntity,
      CommentLikesEntity,
      PostsEntity,
      UsersEntity,
    ]),
  ],
  controllers: [CommentController],
  providers: [CommentService],
})
export class CommentModule {}
