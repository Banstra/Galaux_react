import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommentController } from './controller/comment.controller';
import { CommentService } from './service/comment.service';
import { CommentsEntity } from '../typeorm/entities/Comments.entity';
import { PostsEntity } from '../typeorm/entities/Posts.entity';
import { UsersEntity } from '../typeorm/entities/Users.entity';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    AuditModule,
    TypeOrmModule.forFeature([CommentsEntity, PostsEntity, UsersEntity]),
  ],
  controllers: [CommentController],
  providers: [CommentService],
})
export class CommentModule {}
