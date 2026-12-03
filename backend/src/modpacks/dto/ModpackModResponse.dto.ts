import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { ModDto } from '@galaux/core-types';

@Exclude()
export class ModpackModResponseDto implements ModDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: 'Example Mod' })
  name: string;

  @Expose()
  @ApiProperty({ example: 'example-mod', nullable: true })
  slug: string | null;

  @Expose()
  @ApiProperty({ example: 'A helpful mod', nullable: true })
  description: string | null;

  @Expose()
  @ApiProperty({ example: 'https://example.com/icon.png', nullable: true })
  iconUrl: string | null;

  @Expose()
  @ApiProperty({ example: '1.0.0' })
  version: string;
}
