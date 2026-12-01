import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { CommentsEntity } from './Comments.entity';
import { UsersEntity } from './Users.entity';

@Entity('comment_likes', { schema: 'public' })
export class CommentLikesEntity {
  @Column('bigint', { primary: true, name: 'user_id' })
  userId!: string;

  @Column('bigint', { primary: true, name: 'comment_id' })
  commentId!: string;

  @Column('timestamp with time zone', {
    name: 'created_at',
    default: () => 'now()',
  })
  createdAt!: Date;

  @ManyToOne(
    () => CommentsEntity,
    (commentsEntity) => commentsEntity.commentLikes,
  )
  @JoinColumn([{ name: 'comment_id', referencedColumnName: 'id' }])
  comment!: CommentsEntity;

  @ManyToOne(() => UsersEntity, (usersEntity) => usersEntity.commentLikes)
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user!: UsersEntity;
}
