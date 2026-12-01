import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ModpackModsEntity } from './ModpackMods.entity';
import { UsersEntity } from './Users.entity';
import { ServersEntity } from './Servers.entity';

@Entity('modpacks', { schema: 'public' })
export class ModpacksEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('character varying', { name: 'name', length: 255 })
  name!: string;

  @Column('text', { name: 'description', nullable: true })
  description!: string | null;

  @Column('character varying', {
    name: 'icon_url',
    nullable: true,
    length: 500,
  })
  iconUrl!: string | null;

  @Column('character varying', { name: 'mc_version', length: 20 })
  mcVersion!: string;

  @Column('character varying', { name: 'version', length: 50 })
  version!: string;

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

  @OneToMany(() => ModpackModsEntity, (modpackMod) => modpackMod.modpack)
  modpackMods!: ModpackModsEntity[];

  @ManyToOne(() => UsersEntity, (user) => user.modpacks)
  @JoinColumn([{ name: 'creator_id', referencedColumnName: 'id' }])
  creator!: UsersEntity;

  @OneToMany(() => ServersEntity, (server) => server.modpack)
  servers!: ServersEntity[];
}
