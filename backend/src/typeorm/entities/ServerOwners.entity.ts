import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { ServerOwnerRole } from '@galaux/core-types';
import { ServersEntity } from './Servers.entity';
import { UsersEntity } from './Users.entity';

@Index('server_owners_pkey', ['serverId', 'userId'], { unique: true })
@Index('server_owners_server_id_idx', ['serverId'], {})
@Index('server_owners_single_owner_idx', ['serverId'], {
  unique: true,
  where: `"role" = 'OWNER'`,
})
@Entity('server_owners', { schema: 'public' })
export class ServerOwnersEntity {
  @Column('integer', { primary: true, name: 'user_id' })
  userId!: number;

  @Column('integer', { primary: true, name: 'server_id' })
  serverId!: number;

  @Column('character varying', {
    name: 'role',
    length: 20,
    default: () => `'${ServerOwnerRole.MODERATOR}'`,
  })
  role!: ServerOwnerRole;

  @Column('timestamp with time zone', {
    name: 'added_at',
    default: () => 'now()',
  })
  addedAt!: Date;

  @ManyToOne(() => ServersEntity, (server) => server.serverOwners)
  @JoinColumn([{ name: 'server_id', referencedColumnName: 'id' }])
  server!: ServersEntity;

  @ManyToOne(() => UsersEntity, (user) => user.serverOwners)
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user!: UsersEntity;
}
