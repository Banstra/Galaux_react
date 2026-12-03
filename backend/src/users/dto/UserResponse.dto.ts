import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Transform, Type } from 'class-transformer';
import { UserCustomsResponseDto } from './UserCustomsResponse.dto';
import { UserBadgeDto, UserProfileDto, UserRole } from '@galaux/core-types';

type UserRoleSource = {
  userRoles?: { role: UserRole }[];
  roles?: UserRole[];
};

function extractUserRoles(source: unknown): UserRole[] {
  if (typeof source !== 'object' || source === null) return [];

  const userRoleSource = source as UserRoleSource;
  if (Array.isArray(userRoleSource.userRoles)) {
    return userRoleSource.userRoles.map(({ role }) => role);
  }
  return Array.isArray(userRoleSource.roles) ? userRoleSource.roles : [];
}

@Exclude()
export class UserResponseDto implements UserProfileDto {
  @Expose()
  @ApiProperty({ description: 'ID пользователя', example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ description: 'Имя пользователя', example: 'testUser123' })
  username: string;

  @Expose()
  @ApiProperty({
    type: 'string',
    description: 'Отображаемое имя',
    example: 'Мое Имя',
    nullable: true,
  })
  displayName: string | null;

  @Expose()
  @ApiProperty({ example: false })
  isOnline: boolean;

  @Expose()
  @ApiProperty({ description: 'Email', example: 'test@example.com' })
  email: string;

  @Expose()
  @Transform(({ obj }) => extractUserRoles(obj))
  @ApiProperty({ enum: UserRole, isArray: true, example: [UserRole.PLAYER] })
  roles: UserRole[];

  @Expose()
  @ApiProperty({ description: 'Баланс', example: 0.0 })
  balance: number;

  @Expose()
  @ApiProperty({ description: 'Дата создания' })
  createdAt: string;

  @Expose()
  @ApiProperty({
    type: 'string',
    description: 'Информация профиля',
    example: '**Люблю** майнкрафт',
    nullable: true,
  })
  profileInfo: string | null;

  @Expose()
  @ApiProperty({
    type: 'string',
    description: 'Telegram ссылка',
    example: 'https://t.me/username',
    nullable: true,
  })
  telegramLink: string | null;

  @Expose()
  @ApiProperty({
    type: 'string',
    description: 'Discord ссылка',
    example: 'https://discord.gg/invite',
    nullable: true,
  })
  discordLink: string | null;

  @Expose()
  @Transform(({ obj }) => obj.userCustoms ?? obj.customs, { toClassOnly: true })
  @Type(() => UserCustomsResponseDto)
  @ApiProperty({ type: UserCustomsResponseDto, nullable: true })
  customs: UserCustomsResponseDto | null;

  @Expose()
  @Transform(({ obj }) => obj.badges || [])
  @ApiProperty({
    type: [Object],
    description: 'Бейджи пользователя',
    default: [],
  })
  badges: UserBadgeDto[];
}
