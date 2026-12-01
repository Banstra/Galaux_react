import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BansEntity } from './Bans.entity';
import { FollowedServersEntity } from './FollowedServers.entity';
import { PostsEntity } from './Posts.entity';
import { ServerOwnersEntity } from './ServerOwners.entity';
import { ServerStatsEntity } from './ServerStats.entity';
import { McVersionsEntity } from './McVersions.entity';
import { ModpacksEntity } from './Modpacks.entity';
import { ShopsEntity } from './Shops.entity';

// Индексы из вашей SQL-схемы
@Index('servers_pkey', ['id'], { unique: true })
@Index('servers_ip_key', ['ip'], { unique: true })
@Index('servers_is_whitelist_idx', ['isWhitelist'], {})
@Index('servers_mc_version_id_idx', ['mcVersionId'], {})
@Index('servers_status_idx', ['status'], {})
@Entity('servers', { schema: 'public' })
export class ServersEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('character varying', { name: 'name', length: 255 })
  name!: string;

  @Column('character varying', { name: 'ip', unique: true, length: 255 })
  ip!: string;

  @Column('character varying', {
    name: 'status',
    length: 20,
    default: () => "'offline'",
  })
  status!: string;

  @Column('text', { name: 'description', nullable: true })
  description!: string | null;

  @Column('boolean', { name: 'is_whitelist', default: () => 'false' })
  isWhitelist!: boolean;

  @Column('bigint', { name: 'mc_version_id' })
  mcVersionId!: string;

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

  @OneToMany(() => BansEntity, (bansEntity) => bansEntity.server)
  bans!: BansEntity[];

  @OneToMany(
    () => FollowedServersEntity,
    (followedServersEntity) => followedServersEntity.server,
  )
  followedServers!: FollowedServersEntity[];

  @OneToMany(() => PostsEntity, (postsEntity) => postsEntity.server)
  posts!: PostsEntity[];

  @OneToMany(
    () => ServerOwnersEntity,
    (serverOwnersEntity) => serverOwnersEntity.server,
  )
  serverOwners!: ServerOwnersEntity[];

  @OneToMany(
    () => ServerStatsEntity,
    (serverStatsEntity) => serverStatsEntity.server,
  )
  serverStats!: ServerStatsEntity[];

  @ManyToOne(
    () => McVersionsEntity,
    (mcVersionsEntity) => mcVersionsEntity.servers,
  )
  @JoinColumn([{ name: 'mc_version_id', referencedColumnName: 'id' }])
  mcVersion!: McVersionsEntity;

  @ManyToOne(() => ModpacksEntity, (modpacksEntity) => modpacksEntity.servers)
  @JoinColumn([{ name: 'modpack_id', referencedColumnName: 'id' }])
  modpack!: ModpacksEntity;

  @OneToMany(() => ShopsEntity, (shopsEntity) => shopsEntity.server)
  shops!: ShopsEntity[];
}
