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
  @PrimaryGeneratedColumn('increment')
  id!: number;

  @Column('integer', { name: 'server_id' })
  serverId!: number;

  @Column('integer', { name: 'player_count' })
  playerCount!: number;

  @Column('timestamp with time zone', {
    name: 'recorded_at',
    default: () => 'now()',
  })
  recordedAt!: Date;

  @ManyToOne(() => ServersEntity, (serversEntity) => serversEntity.serverStats)
  @JoinColumn([{ name: 'server_id', referencedColumnName: 'id' }])
  server!: ServersEntity;
}
