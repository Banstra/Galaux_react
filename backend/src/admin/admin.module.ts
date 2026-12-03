import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommentsEntity } from '../typeorm/entities/Comments.entity';
import { BansEntity } from '../typeorm/entities/Bans.entity';
import { ModpacksEntity } from '../typeorm/entities/Modpacks.entity';
import { ModsEntity } from '../typeorm/entities/Mods.entity';
import { PostsEntity } from '../typeorm/entities/Posts.entity';
import { ServersEntity } from '../typeorm/entities/Servers.entity';
import { TransactionsEntity } from '../typeorm/entities/Transactions.entity';
import { UsersEntity } from '../typeorm/entities/Users.entity';
import { UserRolesEntity } from '../typeorm/entities/UserRoles.entity';
import { UserLogsEntity } from '../typeorm/entities/UserLogs.entity';
import { UsersModule } from '../users/users.module';
import { AdminGuard } from '../auth/guards/admin.guard';
import { AdminController } from './controller/admin.controller';
import { AdminService } from './service/admin.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BansEntity,
      CommentsEntity,
      ModpacksEntity,
      ModsEntity,
      PostsEntity,
      ServersEntity,
      TransactionsEntity,
      UsersEntity,
      UserRolesEntity,
      UserLogsEntity,
    ]),
    UsersModule,
  ],
  controllers: [AdminController],
  providers: [AdminService, AdminGuard],
})
export class AdminModule {}
