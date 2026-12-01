import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { ServersEntity } from './Servers.entity';
import { UsersEntity } from './Users.entity';

@Index('followed_servers_server_id_idx', ['serverId'], {})
@Entity('followed_servers', { schema: 'public' })
export class FollowedServersEntity {
  @Column('bigint', { primary: true, name: 'user_id' })
  userId!: string;

  @Column('bigint', { primary: true, name: 'server_id' })
  serverId!: string;

  @Column('timestamp with time zone', {
    name: 'followed_at',
    default: () => 'now()',
  })
  @Column('timestamp with time zone', {
    name: 'followed_at',
    default: () => 'now()',
  })
  followedAt!: Date;

  @ManyToOne(() => ServersEntity, (server) => server.followedServers)
  @JoinColumn([{ name: 'server_id', referencedColumnName: 'id' }])
  server!: ServersEntity;

  @ManyToOne(() => UsersEntity, (user) => user.followedServers)
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user!: UsersEntity;
}
