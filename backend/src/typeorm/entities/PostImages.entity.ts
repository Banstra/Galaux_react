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
  @PrimaryGeneratedColumn('increment')
  id!: number;

  @Column('character varying', { name: 'image_url', length: 255 })
  imageUrl!: string;

  @Column('integer', {
    name: 'order_index',
    nullable: true,
    default: () => '0',
  })
  orderIndex!: number | null;

  @ManyToOne(() => PostsEntity, (postsEntity) => postsEntity.postImages)
  @JoinColumn([{ name: 'post_id', referencedColumnName: 'id' }])
  post!: PostsEntity;
}
