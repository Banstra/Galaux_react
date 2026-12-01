import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UsersEntity } from './Users.entity';
import { FriendshipStatus } from '@galaux/core-types';

@Index('friendships_addressee_id_status_idx', ['addresseeId', 'status'], {})
@Index('friendships_requester_id_status_idx', ['requesterId', 'status'], {})
@Entity('friendships', { schema: 'public' })
export class FriendshipsEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('bigint', { name: 'requester_id' })
  requesterId!: string;

  @Column('bigint', { name: 'addressee_id' })
  addresseeId!: string;

  @Column('enum', {
    name: 'status',
    enum: FriendshipStatus,
    default: FriendshipStatus.PENDING,
  })
  status!: FriendshipStatus;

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

  @ManyToOne(() => UsersEntity, (user) => user.friendshipsRequested)
  @JoinColumn([{ name: 'requester_id', referencedColumnName: 'id' }])
  requester!: UsersEntity;

  @ManyToOne(() => UsersEntity, (user) => user.friendshipsReceived)
  @JoinColumn([{ name: 'addressee_id', referencedColumnName: 'id' }])
  addressee!: UsersEntity;
}
