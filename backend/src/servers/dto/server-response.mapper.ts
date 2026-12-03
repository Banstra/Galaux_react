import { plainToInstance } from 'class-transformer';
import { ServerStatsEntity } from '../../typeorm/entities/ServerStats.entity';
import { ServersEntity } from '../../typeorm/entities/Servers.entity';
import { ServerResponseDto } from './ServerResponse.dto';

export function toServerResponseDto(server: ServersEntity): ServerResponseDto {
  const latestStat = server.serverStats?.reduce<ServerStatsEntity | null>(
    (latest, stat) =>
      !latest || stat.recordedAt > latest.recordedAt ? stat : latest,
    null,
  );

  const modpack = server.modpack
    ? {
        id: server.modpack.id,
        name: server.modpack.name,
        description: server.modpack.description,
        iconUrl: server.modpack.iconUrl,
        mcVersion: server.modpack.mcVersion,
        version: server.modpack.version,
        modsCount: server.modpack.modpackMods?.length ?? 0,
      }
    : null;

  return plainToInstance(
    ServerResponseDto,
    {
      id: server.id,
      name: server.name,
      ip: server.ip,
      status: server.status,
      description: server.description,
      isWhitelist: server.isWhitelist,
      onlinePlayers: latestStat?.playerCount ?? 0,
      maxPlayers: null,
      mcVersion: server.mcVersion
        ? {
            id: server.mcVersion.id,
            name: server.mcVersion.name,
            releaseVersion: server.mcVersion.releaseVersion,
            downloadLink: server.mcVersion.downloadLink,
          }
        : null,
      modpack,
      members: (server.serverOwners ?? []).flatMap((member) =>
        member.user
          ? [{ user: member.user, role: member.role }]
          : [],
      ),
      shop: server.shop
        ? {
            id: server.shop.id,
            isActive: server.shop.isActive,
            createdAt: server.shop.createdAt.toISOString(),
          }
        : null,
    },
    { excludeExtraneousValues: true },
  );
}
