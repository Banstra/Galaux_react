import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PostsEntity } from './Posts.entity';

@Entity('post_images', { schema: 'public' })
export class PostImagesEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('character varying', { name: 'image_url', length: 255 })
  imageUrl!: string;

  @Column('bigint', { name: 'order_index', nullable: true, default: () => '0' })
  orderIndex!: string | null;

  @ManyToOne(() => PostsEntity, (postsEntity) => postsEntity.postImages)
  @JoinColumn([{ name: 'post_id', referencedColumnName: 'id' }])
  post!: PostsEntity;
}
