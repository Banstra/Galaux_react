import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServersEntity } from '../typeorm/entities/Servers.entity';
import { ServerOwnersEntity } from '../typeorm/entities/ServerOwners.entity';
import { ServerStatsEntity } from '../typeorm/entities/ServerStats.entity';
import { ShopsEntity } from '../typeorm/entities/Shops.entity';
import { McVersionsEntity } from '../typeorm/entities/McVersions.entity';
import { ModpacksEntity } from '../typeorm/entities/Modpacks.entity';
import { UsersEntity } from '../typeorm/entities/Users.entity';
import { ServerController } from './controller/server.controller';
import { ServerService } from './service/server.service';
import { AdminGuard } from '../auth/guards/admin.guard';
import { ServerManagementGuard } from './guards/server-management.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ServersEntity,
      ServerOwnersEntity,
      ServerStatsEntity,
      ShopsEntity,
      McVersionsEntity,
      ModpacksEntity,
      UsersEntity,
    ]),
  ],
  controllers: [ServerController],
  providers: [ServerService, AdminGuard, ServerManagementGuard],
  exports: [ServerService],
})
export class ServerModule {}
