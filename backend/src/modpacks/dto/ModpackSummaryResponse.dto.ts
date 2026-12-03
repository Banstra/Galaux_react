import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { ModpackSummaryDto } from '@galaux/core-types';

@Exclude()
export class ModpackSummaryResponseDto implements ModpackSummaryDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: 'Example Modpack' })
  name: string;

  @Expose()
  @ApiProperty({ example: 'A collection of mods', nullable: true })
  description: string | null;

  @Expose()
  @ApiProperty({ example: 'https://example.com/icon.png', nullable: true })
  iconUrl: string | null;

  @Expose()
  @ApiProperty({ example: '1.20.1' })
  mcVersion: string;

  @Expose()
  @ApiProperty({ example: '1.0.0' })
  version: string;

  @Expose()
  @ApiProperty({ example: 24 })
  modsCount: number;
}
