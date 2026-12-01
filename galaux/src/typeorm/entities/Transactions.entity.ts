import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { ProductsEntity } from "./Products.entity";
import { UsersEntity } from "./Users.entity";
import { TransactionStatus } from "@galaux/core-types";

@Index('transactions_user_id_created_at_idx', ['userId', 'createdAt'], {})
@Index('transactions_product_id_idx', ['productId'], {})
@Index('transactions_status_idx', ['status'], {})
@Entity('transactions', { schema: 'public' })
export class TransactionsEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('bigint', { name: 'user_id' })
  userId!: string;

  @Column('bigint', { name: 'product_id' })
  productId!: string;

  @Column('numeric', { name: 'amount', precision: 10, scale: 2 })
  amount!: string;

  @Column('enum', {
    name: 'status',
    enum: TransactionStatus,
    default: TransactionStatus.PENDING,
  })
  status!: TransactionStatus;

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

  @Column('character varying', {
    name: 'external_payment_id',
    nullable: true,
    length: 255,
  })
  externalPaymentId!: string | null;

  @ManyToOne(() => ProductsEntity, (product) => product.transactions)
  @JoinColumn([{ name: 'product_id', referencedColumnName: 'id' }])
  product!: ProductsEntity;

  @ManyToOne(() => UsersEntity, (user) => user.transactions)
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user!: UsersEntity;
}
