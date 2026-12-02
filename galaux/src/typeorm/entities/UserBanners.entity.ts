import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { CosmeticBannersEntity } from './CosmeticBanners.entity';
import { UsersEntity } from './Users.entity';

@Index('user_banners_pkey', ['bannerId', 'userId'], { unique: true })
@Entity('user_banners', { schema: 'public' })
export class UserBannersEntity {
  @Column('integer', { primary: true, name: 'user_id' })
  userId!: number;

  @Column('integer', { primary: true, name: 'banner_id' })
  bannerId!: number;

  @Column('timestamp with time zone', {
    name: 'obtained_at',
    default: () => 'now()',
  })
  obtainedAt!: Date;

  @ManyToOne(
    () => CosmeticBannersEntity,
    (cosmeticBannersEntity) => cosmeticBannersEntity.userBanners,
  )
  @JoinColumn([{ name: 'banner_id', referencedColumnName: 'id' }])
  banner!: CosmeticBannersEntity;

  @ManyToOne(() => UsersEntity, (usersEntity) => usersEntity.userBanners)
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user!: UsersEntity;
}
