import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModpackModsEntity } from '../typeorm/entities/ModpackMods.entity';
import { ModpacksEntity } from '../typeorm/entities/Modpacks.entity';
import { ModsEntity } from '../typeorm/entities/Mods.entity';
import { ServersEntity } from '../typeorm/entities/Servers.entity';
import { UsersEntity } from '../typeorm/entities/Users.entity';
import { ModpackController } from './controller/modpack.controller';
import { ModpackService } from './service/modpack.service';
import { AdminGuard } from '../auth/guards/admin.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ModpackModsEntity,
      ModpacksEntity,
      ModsEntity,
      ServersEntity,
      UsersEntity,
    ]),
  ],
  controllers: [ModpackController],
  providers: [ModpackService, AdminGuard],
  exports: [ModpackService],
})
export class ModpacksModule {}
