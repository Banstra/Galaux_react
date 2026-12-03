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

export class UpdateModpackDto {
  @ApiProperty({ example: 'Example Modpack', required: false, maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @MaxLength(255)
  name?: string;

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

  @ApiProperty({ example: '1.20.1', required: false, maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @MaxLength(20)
  mcVersion?: string;

  @ApiProperty({ example: '1.0.0', required: false, maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @MaxLength(50)
  version?: string;

  @ApiProperty({ example: [1, 2], type: [Number], required: false })
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @IsOptional()
  mods?: number[];
}
