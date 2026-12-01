import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ShopsEntity } from './Shops.entity';
import { TransactionsEntity } from './Transactions.entity';
import { ProductStatus } from '@galaux/core-types';

@Index('products_shop_id_status_idx', ['shopId', 'status'], {})
@Entity('products', { schema: 'public' })
export class ProductsEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('bigint', { name: 'shop_id' })
  shopId!: string;

  @Column('character varying', { name: 'name', length: 255 })
  name!: string;

  @Column('numeric', { name: 'price', precision: 10, scale: 2 })
  price!: string;

  @Column('enum', {
    name: 'status',
    enum: ProductStatus,
    default: ProductStatus.IN_STOCK,
  })
  status!: ProductStatus;

  @Column('text', { name: 'description', nullable: true })
  description!: string | null;

  @Column('character varying', {
    name: 'icon_url',
    nullable: true,
    length: 255,
  })
  iconUrl!: string | null;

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

  @ManyToOne(() => ShopsEntity, (shop) => shop.products)
  @JoinColumn([{ name: 'shop_id', referencedColumnName: 'id' }])
  shop!: ShopsEntity;

  @OneToMany(() => TransactionsEntity, (transaction) => transaction.product)
  transactions!: TransactionsEntity[];
}
