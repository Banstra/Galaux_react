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
import { ServerAdminGuard } from './guards/server-admin.guard';
import { ServerManagementGuard } from './guards/server-management.guard';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    AuditModule,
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
  providers: [ServerService, ServerAdminGuard, ServerManagementGuard],
  exports: [ServerService],
})
export class ServerModule {}
