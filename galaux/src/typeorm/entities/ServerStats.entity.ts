import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ServersEntity } from './Servers.entity';

@Index('server_stats_pkey', ['id'], { unique: true })
@Index('server_stats_server_id_recorded_at_idx', ['serverId', 'recordedAt'], {})
@Entity('server_stats', { schema: 'public' })
export class ServerStatsEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('bigint', { name: 'server_id' })
  serverId!: string;

  @Column('bigint', { name: 'player_count' })
  playerCount!: string;

  @Column('timestamp with time zone', {
    name: 'recorded_at',
    default: () => 'now()',
  })
  recordedAt!: Date;

  @ManyToOne(() => ServersEntity, (serversEntity) => serversEntity.serverStats)
  @JoinColumn([{ name: 'server_id', referencedColumnName: 'id' }])
  server!: ServersEntity;
}
