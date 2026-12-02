import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BadgesEntity } from './Badges.entity';
import { UsersEntity } from './Users.entity';

@Index('user_badges_pkey', ['badgeId', 'userId'], { unique: true })
@Entity('user_badges', { schema: 'public' })
export class UserBadgesEntity {
  @Column('integer', { primary: true, name: 'user_id' })
  userId!: number;

  @Column('integer', { primary: true, name: 'badge_id' })
  badgeId!: number;

  @Column('timestamp with time zone', {
    name: 'awarded_at',
    default: () => 'now()',
  })
  awardedAt!: Date;

  @ManyToOne(() => BadgesEntity, (badgesEntity) => badgesEntity.userBadges)
  @JoinColumn([{ name: 'badge_id', referencedColumnName: 'id' }])
  badge!: BadgesEntity;

  @ManyToOne(() => UsersEntity, (usersEntity) => usersEntity.userBadges)
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user!: UsersEntity;
}
