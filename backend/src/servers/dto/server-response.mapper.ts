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
        mods: (server.modpack.modpackMods ?? []).flatMap((entry) =>
          entry.mod
            ? [
                {
                  id: entry.mod.id,
                  name: entry.mod.name,
                  slug: entry.mod.slug,
                  description: entry.mod.description,
                  iconUrl: entry.mod.iconUrl,
                  version: entry.modVersion,
                },
              ]
            : [],
        ),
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
      modpack,
      owners: (server.serverOwners ?? []).flatMap((owner) =>
        owner.user ? [owner.user] : [],
      ),
    },
    { excludeExtraneousValues: true },
  );
}
