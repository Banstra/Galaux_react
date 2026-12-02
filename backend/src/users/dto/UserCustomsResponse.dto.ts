import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';
import { UserCustomsDto } from '@galaux/core-types/src';

@Exclude()
export class UserCustomsResponseDto implements UserCustomsDto {
  @Expose()
  @ApiProperty({ nullable: true, example: 'https://example.com/avatar.png' })
  avatarUrl: string | null;

  @Expose()
  @ApiProperty({ nullable: true, example: 'https://example.com/skin.png' })
  skinUrl: string | null;

  @Expose()
  @ApiProperty({ nullable: true, example: 'Люблю майнкрафт' })
  bio: string | null;

  @Expose()
  @ApiProperty({ nullable: true, example: 1 })
  activeBannerId: number | null;
}
