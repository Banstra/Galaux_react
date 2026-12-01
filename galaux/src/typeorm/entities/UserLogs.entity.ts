import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UsersEntity } from './Users.entity';
import { UserAction } from '@galaux/core-types';

@Index('user_logs_action_created_at_idx', ['action', 'createdAt'], {})
@Index('user_logs_user_id_created_at_idx', ['userId', 'createdAt'], {})
@Entity('user_logs', { schema: 'public' })
export class UserLogsEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('bigint', { name: 'user_id', nullable: true })
  userId!: string | null;

  @Column('enum', { name: 'action', enum: UserAction })
  action!: UserAction;

  @Column('jsonb', { name: 'details', nullable: true })
  details!: object | null;

  @Column('character varying', {
    name: 'ip_address',
    nullable: true,
    length: 45,
  })
  ipAddress!: string | null;

  @Column('text', { name: 'user_agent', nullable: true })
  userAgent!: string | null;

  @Column('timestamp with time zone', {
    name: 'created_at',
    default: () => 'now()',
  })
  createdAt!: Date;

  @ManyToOne(() => UsersEntity, (user) => user.userLogs)
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user!: UsersEntity;
}
