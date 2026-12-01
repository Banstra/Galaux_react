import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { McVersionsEntity } from './McVersions.entity';

@Index(
  'mod_engine_versions_engine_name_version_mc_version_id_idx',
  ['engineName', 'mcVersionId', 'version'],
  { unique: true },
)
@Entity('mod_engine_versions', { schema: 'public' })
export class ModEngineVersionsEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('character varying', { name: 'engine_name', length: 50 })
  engineName!: string;

  @Column('character varying', { name: 'version', length: 50 })
  version!: string;

  @Column('integer', { name: 'mc_version_id' })
  mcVersionId!: number;

  @ManyToOne(() => McVersionsEntity, (mcVersion) => mcVersion.modEngineVersions)
  @JoinColumn([{ name: 'mc_version_id', referencedColumnName: 'id' }])
  mcVersion!: McVersionsEntity;
}
