import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdateServerDto {
  @ApiProperty({ example: 'Galaux Main', required: false, maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @MaxLength(255)
  name?: string;

  @ApiProperty({ example: 'play.galaux.net', required: false, maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @MaxLength(255)
  ip?: string;

  @ApiProperty({ example: 'offline', required: false, maxLength: 20 })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  status?: string;

  @ApiProperty({
    example: 'Основной сервер проекта',
    required: false,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  description?: string | null;

  @ApiProperty({ example: false, required: false })
  @IsBoolean()
  @IsOptional()
  isWhitelist?: boolean;

  @ApiProperty({ example: 1, required: false })
  @IsInt()
  @IsOptional()
  mcVersionId?: number;
}
