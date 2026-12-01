import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { UserRole, UserDto } from '@galaux/core-types';

@Exclude()
export class UserResponseDto implements UserDto {
  avatarUrl: string | null;
  isOnline: boolean;
  @Expose()
  @ApiProperty({ description: 'ID пользователя', example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ description: 'Имя пользователя', example: 'testUser123' })
  username: string;

  @Expose()
  @ApiProperty({
    description: 'Отображаемое имя',
    example: null,
    required: false,
  })
  displayName: string | null;

  @Expose()
  @ApiProperty({ description: 'Email', example: 'test@example.com' })
  email: string;

  @Expose()
  @ApiProperty({
    description: 'Роль пользователя',
    enum: UserRole,
    example: UserRole.PLAYER,
  })
  role: UserRole;

  @Expose()
  @ApiProperty({ description: 'Баланс', example: 0.0 })
  balance: number;

  @Expose()
  @ApiProperty({
    description: 'Дата создания',
    example: '2026-11-24T09:52:54.256Z',
  })
  createdAt: string;

  @Expose()
  @ApiProperty({
    description: 'Информация профиля',
    example: null,
    required: false,
  })
  profileInfo: string | null;

  @Expose()
  @ApiProperty({
    description: 'UUID Minecraft',
    example: null,
    required: false,
  })
  minecraftUuid: string | null;

  @Expose()
  @ApiProperty({
    description: 'Telegram ссылка',
    example: null,
    required: false,
  })
  telegramLink: string | null;

  @Expose()
  @ApiProperty({
    description: 'Discord ссылка',
    example: null,
    required: false,
  })
  discordLink: string | null;
}
