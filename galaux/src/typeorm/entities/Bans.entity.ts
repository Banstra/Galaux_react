import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UsersEntity } from './Users.entity';
import { ServersEntity } from './Servers.entity';

@Index(
  'bans_user_id_server_id_ban_time_end_idx',
  ['userId', 'serverId', 'banTimeEnd'],
  {},
)
@Index('bans_ban_time_end_idx', ['banTimeEnd'], {})
@Index('bans_banned_by_idx', ['bannedBy'], {})
@Entity('bans', { schema: 'public' })
export class BansEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('bigint', { name: 'user_id' })
  userId!: string;

  @Column('bigint', { name: 'server_id' })
  serverId!: string;

  @Column('bigint', { name: 'banned_by' })
  bannedBy!: string;

  @Column('character varying', { name: 'cause', nullable: true, length: 255 })
  cause!: string | null;

  @Column('timestamp with time zone', {
    name: 'ban_time_start',
    default: () => 'now()',
  })
  banTimeStart!: Date;

  @Column('timestamp with time zone', { name: 'ban_time_end', nullable: true })
  banTimeEnd!: Date | null;

  @ManyToOne(() => UsersEntity, (user) => user.bansReceived)
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user!: UsersEntity;

  @ManyToOne(() => ServersEntity, (server) => server.bans)
  @JoinColumn([{ name: 'server_id', referencedColumnName: 'id' }])
  server!: ServersEntity;

  @ManyToOne(() => UsersEntity, (admin) => admin.bansIssued)
  @JoinColumn([{ name: 'banned_by', referencedColumnName: 'id' }])
  bannedByAdmin!: UsersEntity;
}
