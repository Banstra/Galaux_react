import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import { ServerDto } from '@galaux/core-types';
import { UserShortResponseDto } from '../../users/dto/UserShortResponse.dto';
import { ModpackResponseDto } from '../../modpacks/dto/ModpackResponse.dto';

@Exclude()
export class ServerResponseDto implements ServerDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: 'Galaux Main' })
  name: string;

  @Expose()
  @ApiProperty({ example: 'play.galaux.net' })
  ip: string;

  @Expose()
  @ApiProperty({ example: 'offline' })
  status: string;

  @Expose()
  @ApiProperty({ example: 'Основной сервер проекта', nullable: true })
  description: string | null;

  @Expose()
  @ApiProperty({ example: false })
  isWhitelist: boolean;

  @Expose()
  @ApiProperty({ example: 12 })
  onlinePlayers: number;

  @Expose()
  @ApiProperty({ example: null, nullable: true })
  maxPlayers: number | null;

  @Expose()
  @Type(() => ModpackResponseDto)
  @ApiProperty({ type: ModpackResponseDto, nullable: true })
  modpack: ModpackResponseDto | null;

  @Expose()
  @Type(() => UserShortResponseDto)
  @ApiProperty({ type: [UserShortResponseDto] })
  owners: UserShortResponseDto[];
}
