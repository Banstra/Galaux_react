import {
  Column,
  Entity,
  ManyToMany,
  OneToMany,
  PrimaryGeneratedColumn,
  JoinTable,
} from 'typeorm';
import { ModEngineVersionsEntity } from './ModEngineVersions.entity';
import { ModsEntity } from './Mods.entity';
import { ServersEntity } from './Servers.entity';

@Entity('mc_versions', { schema: 'public' })
export class McVersionsEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('character varying', { name: 'name', length: 255 })
  name!: string;

  @Column('character varying', {
    name: 'download_link',
    nullable: true,
    length: 255,
  })
  downloadLink!: string | null;

  @Column('character varying', {
    name: 'release_version',
    nullable: true,
    length: 50,
  })
  releaseVersion!: string | null;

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

  @OneToMany(
    () => ModEngineVersionsEntity,
    (engineVersion) => engineVersion.mcVersion,
  )
  modEngineVersions!: ModEngineVersionsEntity[];

  @ManyToMany(() => ModsEntity, (mod) => mod.mcVersions)
  @JoinTable({
    name: 'mods_mc_versions',
    joinColumns: [{ name: 'mc_version_id', referencedColumnName: 'id' }],
    inverseJoinColumns: [{ name: 'mod_id', referencedColumnName: 'id' }],
    schema: 'public',
  })
  mods!: ModsEntity[];

  @OneToMany(() => ServersEntity, (server) => server.mcVersion)
  servers!: ServersEntity[];
}
