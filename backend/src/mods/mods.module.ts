import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { McVersionsEntity } from '../typeorm/entities/McVersions.entity';
import { ModsEntity } from '../typeorm/entities/Mods.entity';
import { ModpackModsEntity } from '../typeorm/entities/ModpackMods.entity';
import { ModController } from './controller/mod.controller';
import { ModService } from './service/mod.service';
import { AdminGuard } from '../auth/guards/admin.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([ModsEntity, McVersionsEntity, ModpackModsEntity]),
  ],
  controllers: [ModController],
  providers: [ModService, AdminGuard],
  exports: [ModService],
})
export class ModsModule {}
