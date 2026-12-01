import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { UserBannersEntity } from './UserBanners.entity';
import { UserCustomsEntity } from './UserCustoms.entity';
import { CosmeticsCategory } from '@galaux/core-types';

@Entity('cosmetic_banners', { schema: 'public' })
export class CosmeticBannersEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('character varying', { name: 'name', length: 100 })
  name!: string;

  @Column('character varying', { name: 'image_url', length: 255 })
  imageUrl!: string;

  @Column('boolean', { name: 'is_animated', default: () => 'false' })
  isAnimated!: boolean;

  @Column('enum', {
    name: 'obtain_method',
    enum: CosmeticsCategory,
    default: CosmeticsCategory.EVENT,
  })
  obtainMethod!: CosmeticsCategory;

  @Column('timestamp with time zone', {
    name: 'available_from',
    nullable: true,
  })
  availableFrom!: Date | null;

  @Column('timestamp with time zone', { name: 'available_to', nullable: true })
  availableTo!: Date | null;

  @Column('timestamp with time zone', {
    name: 'created_at',
    default: () => 'now()',
  })
  createdAt!: Date;

  @OneToMany(() => UserBannersEntity, (userBanner) => userBanner.banner)
  userBanners!: UserBannersEntity[];

  @OneToMany(() => UserCustomsEntity, (custom) => custom.activeBanner)
  userCustoms!: UserCustomsEntity[];
}
