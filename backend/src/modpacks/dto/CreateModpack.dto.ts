import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayUnique,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateModpackDto {
  @ApiProperty({ example: 'Example Modpack', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({
    example: 'A collection of mods',
    required: false,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  description?: string | null;

  @ApiProperty({
    example: 'https://example.com/icon.png',
    required: false,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  iconUrl?: string | null;

  @ApiProperty({ example: '1.20.1', maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  mcVersion: string;

  @ApiProperty({ example: '1.0.0', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  version: string;

  @ApiProperty({ example: [1, 2], type: [Number], required: false })
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @IsOptional()
  mods?: number[];
}
