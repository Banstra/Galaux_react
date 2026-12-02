import {
  IsString,
  IsOptional,
  IsNotEmpty,
  MaxLength,
  IsNumber,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePostDto {
  @ApiProperty({
    description: 'Заголовок поста',
    example: 'Мой первый пост!',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  title: string;

  @ApiProperty({
    description: 'Текст поста (Markdown)',
    example: '**Привет!** Это мой первый пост.',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  content: string;

  @ApiProperty({
    description: 'ID сервера (если пусто - пост в личную ленту)',
    required: false,
  })
  @IsNumber()
  @IsOptional()
  serverId?: number;

  @ApiProperty({
    description: 'Массив URL картинок (если загружены)',
    example: [
      'https://example.com/image1.png',
      'https://example.com/image2.png',
    ],
    required: false,
    type: [String],
  })
  @IsOptional()
  images?: string[];
}
