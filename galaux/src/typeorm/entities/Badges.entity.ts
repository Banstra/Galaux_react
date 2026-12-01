import {
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserBadgesEntity } from './UserBadges.entity';
import { CosmeticsCategory } from '@galaux/core-types';

@Entity('badges', { schema: 'public' })
export class BadgesEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('character varying', { name: 'name', length: 100 })
  name!: string;

  @Column('character varying', { name: 'icon_url', length: 255 })
  iconUrl!: string;

  @Column('text', { name: 'description', nullable: true })
  description!: string | null;

  @Column('timestamp with time zone', {
    name: 'available_from',
    nullable: true,
  })
  availableFrom!: Date | null;

  @Column('timestamp with time zone', { name: 'available_to', nullable: true })
  availableTo!: Date | null;

  @Column('enum', { name: 'category', nullable: true, enum: CosmeticsCategory })
  category!: CosmeticsCategory | null;

  @OneToMany(() => UserBadgesEntity, (userBadge) => userBadge.badge)
  userBadges!: UserBadgesEntity[];
}
