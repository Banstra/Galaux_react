import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { ModsEntity } from './Mods.entity';
import { ModpacksEntity } from './Modpacks.entity';

@Index('modpack_mods_pkey', ['modId', 'modpackId'], { unique: true })
@Entity('modpack_mods', { schema: 'public' })
export class ModpackModsEntity {
  @Column('integer', { primary: true, name: 'modpack_id' })
  modpackId!: number;

  @Column('integer', { primary: true, name: 'mod_id' })
  modId!: number;

  @Column('character varying', { name: 'mod_version', length: 50 })
  modVersion!: string;

  @Column('boolean', { name: 'is_required', default: () => 'true' })
  isRequired!: boolean;

  @Column('character varying', {
    name: 'config_file_url',
    nullable: true,
    length: 500,
  })
  configFileUrl!: string | null;

  @ManyToOne(() => ModsEntity, (mod) => mod.modpackMods)
  @JoinColumn([{ name: 'mod_id', referencedColumnName: 'id' }])
  mod!: ModsEntity;

  @ManyToOne(() => ModpacksEntity, (modpack) => modpack.modpackMods)
  @JoinColumn([{ name: 'modpack_id', referencedColumnName: 'id' }])
  modpack!: ModpacksEntity;
}
