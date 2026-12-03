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

export class UpdateModDto {
  @ApiProperty({ example: 'Example Mod', required: false, maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @MaxLength(255)
  name?: string;

  @ApiProperty({ example: 'example-mod', required: false, nullable: true })
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  @MaxLength(255)
  slug?: string | null;

  @ApiProperty({ example: 'A helpful mod', required: false, nullable: true })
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

  @ApiProperty({
    example: 'modrinth-project-id',
    required: false,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  @MaxLength(50)
  modrinthId?: string | null;

  @ApiProperty({ example: '123456', required: false, nullable: true })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  curseforgeId?: string | null;

  @ApiProperty({ example: [1, 2], type: [Number], required: false })
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @IsOptional()
  mcVersionIds?: number[];
}
