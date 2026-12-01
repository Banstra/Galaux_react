import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { BansEntity } from './Bans.entity';
import { CommentLikesEntity } from './CommentLikes.entity';
import { CommentsEntity } from './Comments.entity';
import { FollowedServersEntity } from './FollowedServers.entity';
import { FriendshipsEntity } from './Friendships.entity';
import { MessageReactionsEntity } from './MessageReactions.entity';
import { MessagesEntity } from './Messages.entity';
import { ModpacksEntity } from './Modpacks.entity';
import { PostLikesEntity } from './PostLikes.entity';
import { PostsEntity } from './Posts.entity';
import { ServerOwnersEntity } from './ServerOwners.entity';
import { TransactionsEntity } from './Transactions.entity';
import { UserBadgesEntity } from './UserBadges.entity';
import { UserBannersEntity } from './UserBanners.entity';
import { UserCustomsEntity } from './UserCustoms.entity';
import { UserLogsEntity } from './UserLogs.entity';
import { UserRole } from '@galaux/core-types';

@Index('users_created_at_idx', ['createdAt'], {})
@Index('users_last_seen_idx', ['lastSeen'], {})
@Index('users_role_idx', ['role'], {})
@Index('users_updated_at_idx', ['updatedAt'], {})
@Index('users_discord_link_key', ['discordLink'], { unique: true })
@Index('users_email_key', ['email'], { unique: true })
@Index('users_minecraft_UUID_key', ['minecraftUuid'], { unique: true })
@Index('users_telegram_link_key', ['telegramLink'], { unique: true })
@Index('users_username_key', ['username'], { unique: true })
@Entity('users', { schema: 'public' })
export class UsersEntity {
  @PrimaryGeneratedColumn({ type: 'bigint', name: 'id' })
  id!: string;

  @Column('character varying', { name: 'username', unique: true, length: 50 })
  username!: string;

  @Column('character varying', {
    name: 'display_name',
    nullable: true,
    length: 255,
  })
  displayName!: string | null;

  @Column('character varying', { name: 'password_hash' })
  passwordHash!: string;

  @Column('character varying', { name: 'email', unique: true, length: 255 })
  email!: string;

  @Column('text', { name: 'profile_info', nullable: true })
  profileInfo!: string | null;

  @Column('uuid', { name: 'UUID', nullable: true })
  uuid!: string | null;

  @Column('numeric', {
    name: 'balance',
    nullable: true,
    precision: 12,
    scale: 2,
  })
  balance!: string | null;

  @Column('enum', { name: 'role', nullable: true, enum: UserRole })
  role!: UserRole | null;

  @Column('character varying', {
    name: 'telegram_link',
    nullable: true,
    unique: true,
  })
  telegramLink!: string | null;

  @Column('character varying', {
    name: 'discord_link',
    nullable: true,
    unique: true,
  })
  discordLink!: string | null;

  @Column('uuid', { name: 'minecraft_UUID', nullable: true, unique: true })
  minecraftUuid!: string | null;

  @Column('timestamp without time zone', { name: 'last_seen', nullable: true })
  lastSeen!: Date | null;

  @Column('boolean', { name: 'is_banned', nullable: true })
  isBanned!: boolean | null;

  @Column('boolean', { name: 'is_online', nullable: true })
  isOnline!: boolean | null;

  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamptz',
  })
  createdAt!: Date;

  @UpdateDateColumn({
    name: 'updated_at',
    type: 'timestamptz',
  })
  updatedAt!: Date;

  @OneToMany(() => BansEntity, (ban) => ban.bannedByAdmin)
  bansIssued!: BansEntity[];

  @OneToMany(() => BansEntity, (ban) => ban.user)
  bansReceived!: BansEntity[];

  @OneToMany(() => CommentLikesEntity, (like) => like.user)
  commentLikes!: CommentLikesEntity[];

  @OneToMany(() => CommentsEntity, (comment) => comment.author)
  comments!: CommentsEntity[];

  @OneToMany(() => FollowedServersEntity, (follow) => follow.user)
  followedServers!: FollowedServersEntity[];

  @OneToMany(() => FriendshipsEntity, (friendship) => friendship.addressee)
  friendshipsReceived!: FriendshipsEntity[];

  @OneToMany(() => FriendshipsEntity, (friendship) => friendship.requester)
  friendshipsRequested!: FriendshipsEntity[];

  @OneToMany(() => MessageReactionsEntity, (reaction) => reaction.user)
  messageReactions!: MessageReactionsEntity[];

  @OneToMany(() => MessagesEntity, (message) => message.receiver)
  messagesReceived!: MessagesEntity[];

  @OneToMany(() => MessagesEntity, (message) => message.sender)
  messagesSent!: MessagesEntity[];

  @OneToMany(() => ModpacksEntity, (modpack) => modpack.creator)
  modpacks!: ModpacksEntity[];

  @OneToMany(() => PostLikesEntity, (like) => like.user)
  postLikes!: PostLikesEntity[];

  @OneToMany(() => PostsEntity, (post) => post.author)
  posts!: PostsEntity[];

  @OneToMany(() => ServerOwnersEntity, (owner) => owner.user)
  serverOwners!: ServerOwnersEntity[];

  @OneToMany(() => TransactionsEntity, (transaction) => transaction.user)
  transactions!: TransactionsEntity[];

  @OneToMany(() => UserBadgesEntity, (badge) => badge.user)
  userBadges!: UserBadgesEntity[];

  @OneToMany(() => UserBannersEntity, (banner) => banner.user)
  userBanners!: UserBannersEntity[];

  @OneToOne(() => UserCustomsEntity, (custom) => custom.user)
  userCustoms!: UserCustomsEntity;

  @OneToMany(() => UserLogsEntity, (log) => log.user)
  userLogs!: UserLogsEntity[];
}
