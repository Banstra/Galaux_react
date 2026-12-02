import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
} from 'typeorm';
import { CosmeticBannersEntity } from './CosmeticBanners.entity';
import { UsersEntity } from './Users.entity';

@Index('user_customs_pkey', ['userId'], { unique: true })
@Entity('user_customs', { schema: 'public' })
export class UserCustomsEntity {
  @Column('integer', { primary: true, name: 'user_id' })
  userId!: number;

  @Column('character varying', {
    name: 'avatar_url',
    nullable: true,
    length: 255,
  })
  avatarUrl!: string | null;

  @Column('character varying', {
    name: 'skin_url',
    nullable: true,
    length: 255,
  })
  skinUrl!: string | null;

  @Column('text', { name: 'bio', nullable: true })
  bio!: string | null;

  @ManyToOne(
    () => CosmeticBannersEntity,
    (cosmeticBannersEntity) => cosmeticBannersEntity.userCustoms,
  )
  @JoinColumn([{ name: 'active_banner_id', referencedColumnName: 'id' }])
  activeBanner!: CosmeticBannersEntity;

  @OneToOne(() => UsersEntity, (usersEntity) => usersEntity.userCustoms)
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user!: UsersEntity;
}
