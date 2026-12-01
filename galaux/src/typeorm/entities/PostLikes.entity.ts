import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { PostsEntity } from './Posts.entity';
import { UsersEntity } from './Users.entity';

@Entity('post_likes', { schema: 'public' })
export class PostLikesEntity {
  @Column('bigint', { primary: true, name: 'user_id' })
  userId!: string;

  @Column('bigint', { primary: true, name: 'post_id' })
  postId!: string;

  @Column('timestamp with time zone', {
    name: 'created_at',
    default: () => 'now()',
  })
  createdAt!: Date;

  @ManyToOne(() => PostsEntity, (postsEntity) => postsEntity.postLikes)
  @JoinColumn([{ name: 'post_id', referencedColumnName: 'id' }])
  post!: PostsEntity;

  @ManyToOne(() => UsersEntity, (usersEntity) => usersEntity.postLikes)
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user!: UsersEntity;
}
