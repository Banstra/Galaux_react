import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CommentLikesEntity } from './CommentLikes.entity';
import { UsersEntity } from './Users.entity';
import { PostsEntity } from './Posts.entity';
import { CommentStatus } from '@galaux/core-types';

@Index('comments_pkey', ['id'], { unique: true })
@Index('comments_post_id_status_idx', ['postId', 'status'], {})
@Entity('comments', { schema: 'public' })
export class CommentsEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('bigint', { name: 'post_id' })
  postId!: string;

  @Column('text', { name: 'content' })
  content!: string;

  @Column('enum', {
    name: 'status',
    enum: CommentStatus,
    default: CommentStatus.PENDING,
  })
  status!: CommentStatus;

  @Column('timestamp with time zone', {
    name: 'created_at',
    default: () => 'now()',
  })
  createdAt!: Date;

  @Column('timestamp with time zone', {
    name: 'updated_at',
    default: () => 'now()',
  })
  updatedAt!: Date;

  @OneToMany(() => CommentLikesEntity, (like) => like.comment)
  commentLikes!: CommentLikesEntity[];

  @ManyToOne(() => UsersEntity, (user) => user.comments)
  @JoinColumn([{ name: 'author_id', referencedColumnName: 'id' }])
  author!: UsersEntity;

  @ManyToOne(() => PostsEntity, (post) => post.comments)
  @JoinColumn([{ name: 'post_id', referencedColumnName: 'id' }])
  post!: PostsEntity;
}
