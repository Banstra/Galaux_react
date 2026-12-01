import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ProductsEntity } from './Products.entity';
import { ServersEntity } from './Servers.entity';

@Index('shops_pkey', ['id'], { unique: true })
@Entity('shops', { schema: 'public' })
export class ShopsEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('boolean', { name: 'is_active', default: () => 'true' })
  isActive!: boolean;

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

  @OneToMany(() => ProductsEntity, (productsEntity) => productsEntity.shop)
  products!: ProductsEntity[];

  @ManyToOne(() => ServersEntity, (serversEntity) => serversEntity.shops)
  @JoinColumn([{ name: 'server_id', referencedColumnName: 'id' }])
  server!: ServersEntity;
}
