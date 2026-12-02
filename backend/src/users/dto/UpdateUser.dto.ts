import {
  IsString,
  IsOptional,
  MaxLength,
  IsUrl,
  IsNumber,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserDto {
  @ApiProperty({
    description: 'Отображаемое имя',
    required: false,
    example: 'Мое Имя',
  })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  displayName?: string;

  @ApiProperty({
    description: 'Информация о профиле (Markdown)',
    required: false,
    example: '**Люблю** майнкрафт',
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  profileInfo?: string;

  @ApiProperty({
    description: 'Ссылка на аватар',
    required: false,
    example: 'https://example.com/avatar.png',
  })
  @IsString()
  @IsOptional()
  @IsUrl()
  avatarUrl?: string;

  @ApiProperty({
    description: 'Ссылка на скин',
    required: false,
    example: 'https://example.com/skin.png',
  })
  @IsString()
  @IsOptional()
  @IsUrl()
  skinUrl?: string;

  @ApiProperty({
    description: 'Биография (Bio)',
    required: false,
    example: 'Люблю играть в майнкрафт и общаться',
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  bio?: string;

  @ApiProperty({
    description: 'ID активного баннера',
    required: false,
    example: 1,
  })
  @IsNumber()
  @IsOptional()
  activeBannerId?: number;

  @ApiProperty({
    description: 'Telegram ссылка',
    required: false,
    example: 'https://t.me/username',
  })
  @IsString()
  @IsOptional()
  @IsUrl()
  telegramLink?: string;

  @ApiProperty({
    description: 'Discord ссылка',
    required: false,
    example: 'https://discord.gg/invite',
  })
  @IsString()
  @IsOptional()
  discordLink?: string;
}
