import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import {
  ServerDto,
  ServerMinecraftVersionDto,
  ServerMemberDto,
  ServerShopDto,
} from '@galaux/core-types';
import { ModpackSummaryResponseDto } from '../../modpacks/dto/ModpackSummaryResponse.dto';
import { ServerMemberResponseDto } from './ServerMemberResponse.dto';

@Exclude()
export class ServerMinecraftVersionResponseDto
  implements ServerMinecraftVersionDto
{
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: 'Minecraft 1.20.4' })
  name: string;

  @Expose()
  @ApiProperty({ example: '1.20.4', nullable: true })
  releaseVersion: string | null;

  @Expose()
  @ApiProperty({ example: 'https://example.com/version', nullable: true })
  downloadLink: string | null;
}

@Exclude()
export class ServerShopResponseDto implements ServerShopDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: true })
  isActive: boolean;

  @Expose()
  @ApiProperty({ example: '2026-01-01T12:00:00.000Z' })
  createdAt: string;
}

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
  @Type(() => ServerMinecraftVersionResponseDto)
  @ApiProperty({ type: ServerMinecraftVersionResponseDto, nullable: true })
  mcVersion: ServerMinecraftVersionResponseDto | null;

  @Expose()
  @Type(() => ModpackSummaryResponseDto)
  @ApiProperty({ type: ModpackSummaryResponseDto, nullable: true })
  modpack: ServerDto['modpack'];

  @Expose()
  @Type(() => ServerMemberResponseDto)
  @ApiProperty({ type: [ServerMemberResponseDto] })
  members: ServerMemberDto[];

  @Expose()
  @Type(() => ServerShopResponseDto)
  @ApiProperty({ type: ServerShopResponseDto, nullable: true })
  shop: ServerShopDto | null;
}
