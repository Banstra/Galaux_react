import {
  Column,
  Entity,
  Index,
  ManyToMany,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ModpackModsEntity } from './ModpackMods.entity';
import { McVersionsEntity } from './McVersions.entity';

@Index('mods_slug_key', ['slug'], { unique: true })
@Entity('mods', { schema: 'public' })
export class ModsEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('character varying', { name: 'name', length: 255 })
  name!: string;

  @Column('character varying', {
    name: 'slug',
    nullable: true,
    unique: true,
    length: 255,
  })
  slug!: string | null;

  @Column('text', { name: 'description', nullable: true })
  description!: string | null;

  @Column('character varying', {
    name: 'icon_url',
    nullable: true,
    length: 500,
  })
  iconUrl!: string | null;

  @Column('character varying', {
    name: 'modrinth_id',
    nullable: true,
    length: 50,
  })
  modrinthId!: string | null;

  @Column('bigint', { name: 'curseforge_id', nullable: true })
  curseforgeId!: string | null;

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
    () => ModpackModsEntity,
    (modpackModsEntity) => modpackModsEntity.mod,
  )
  modpackMods!: ModpackModsEntity[];

  @ManyToMany(
    () => McVersionsEntity,
    (mcVersionsEntity) => mcVersionsEntity.mods,
  )
  mcVersions!: McVersionsEntity[];
}
