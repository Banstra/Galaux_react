import { ApiProperty } from '@nestjs/swagger';
import { McVersionDto } from '@galaux/core-types';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class McVersionResponseDto implements McVersionDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: 'Minecraft 1.21.4' })
  name: string;

  @Expose()
  @ApiProperty({ example: '1.21.4', nullable: true })
  releaseVersion: string | null;

  @Expose()
  @ApiProperty({ example: 'https://example.com/minecraft/1.21.4', nullable: true })
  downloadLink: string | null;
}
