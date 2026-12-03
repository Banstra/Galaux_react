import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { ModCatalogDto } from '@galaux/core-types';

@Exclude()
export class ModResponseDto implements ModCatalogDto {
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
  @ApiProperty({ example: 'modrinth-project-id', nullable: true })
  modrinthId: string | null;

  @Expose()
  @ApiProperty({ example: '123456', nullable: true })
  curseforgeId: string | null;

  @Expose()
  @ApiProperty({ example: [1, 2], type: [Number] })
  mcVersionIds: number[];
}
