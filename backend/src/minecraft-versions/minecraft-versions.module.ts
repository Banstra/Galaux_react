import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminGuard } from '../auth/guards/admin.guard';
import { McVersionsEntity } from '../typeorm/entities/McVersions.entity';
import { MinecraftVersionsController } from './minecraft-versions.controller';
import { MinecraftVersionsService } from './minecraft-versions.service';

@Module({
  imports: [TypeOrmModule.forFeature([McVersionsEntity])],
  controllers: [MinecraftVersionsController],
  providers: [MinecraftVersionsService, AdminGuard],
})
export class MinecraftVersionsModule {}
