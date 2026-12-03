import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateServerDto {
  @ApiProperty({ example: 'Galaux Main', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'play.galaux.net', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  ip: string;

  @ApiProperty({ example: 'offline', required: false, maxLength: 20 })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  status?: string;

  @ApiProperty({ example: 'Основной сервер проекта', required: false })
  @IsString()
  @IsOptional()
  description?: string | null;

  @ApiProperty({ example: false, required: false })
  @IsBoolean()
  @IsOptional()
  isWhitelist?: boolean;

  @ApiProperty({ example: 1 })
  @IsInt()
  mcVersionId: number;
}
