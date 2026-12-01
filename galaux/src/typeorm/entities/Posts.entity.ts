import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CommentsEntity } from './Comments.entity';
import { PostImagesEntity } from './PostImages.entity';
import { PostLikesEntity } from './PostLikes.entity';
import { UsersEntity } from './Users.entity';
import { ServersEntity } from './Servers.entity';

@Index('posts_server_id_created_at_idx', ['serverId', 'createdAt'], {})
@Entity('posts', { schema: 'public' })
export class PostsEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('bigint', { name: 'server_id' })
  serverId!: string | null;

  @Column('character varying', { name: 'title', length: 255 })
  title!: string;

  @Column('text', { name: 'content' })
  content!: string;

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

  @OneToMany(() => CommentsEntity, (comment) => comment.post)
  comments!: CommentsEntity[];

  @OneToMany(() => PostImagesEntity, (image) => image.post)
  postImages!: PostImagesEntity[];

  @OneToMany(() => PostLikesEntity, (like) => like.post)
  postLikes!: PostLikesEntity[];

  @ManyToOne(() => UsersEntity, (user) => user.posts)
  @JoinColumn([{ name: 'author_id', referencedColumnName: 'id' }])
  author!: UsersEntity;

  @ManyToOne(() => ServersEntity, (server) => server.posts)
  @JoinColumn([{ name: 'server_id', referencedColumnName: 'id' }])
  server!: ServersEntity;
}
