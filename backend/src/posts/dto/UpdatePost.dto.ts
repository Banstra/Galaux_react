import { IsString, IsOptional, MaxLength, IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdatePostDto {
  @ApiProperty({
    description: 'Новый заголовок поста',
    example: 'Обновленный заголовок',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  title?: string;

  @ApiProperty({
    description: 'Новый текст поста (Markdown)',
    example: '**Обновленный** текст поста',
    required: false,
  })
  @IsString()
  @IsOptional()
  @MaxLength(5000)
  content?: string;

  @ApiProperty({
    description: 'Новый массив URL картинок',
    example: ['https://example.com/new-image.png'],
    required: false,
    type: [String],
  })
  @IsArray()
  @IsOptional()
  images?: string[];
}
