import {
  Column,
  Entity,
  Index,
  JoinColumn,
  OneToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ProductsEntity } from './Products.entity';
import { ServersEntity } from './Servers.entity';

@Index('shops_pkey', ['id'], { unique: true })
@Index('shops_server_id_key', ['serverId'], { unique: true })
@Entity('shops', { schema: 'public' })
export class ShopsEntity {
  @PrimaryGeneratedColumn('increment')
  id!: number;

  @Column('boolean', { name: 'is_active', default: () => 'true' })
  isActive!: boolean;

  @Column('integer', { name: 'server_id' })
  serverId!: number;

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

  @OneToOne(() => ServersEntity, (serversEntity) => serversEntity.shop, {
    nullable: false,
  })
  @JoinColumn([{ name: 'server_id', referencedColumnName: 'id' }])
  server!: ServersEntity;
}
