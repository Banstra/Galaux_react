import { IsString, IsOptional, MaxLength, IsUrl } from 'class-validator';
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
