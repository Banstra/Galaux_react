import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { ConfigModule } from '@nestjs/config';
import { MessageModule } from './message/message.module';
import { FriendshipModule } from './friendships/friendship.module';
import { PostModule } from './posts/post.module';
import { CommentModule } from './comments/comment.module';
import { DatabaseModule } from './database/database.module';
import { ServerModule } from './servers/server.module';
import { ModsModule } from './mods/mods.module';
import { ModpacksModule } from './modpacks/modpacks.module';
import { AdminModule } from './admin/admin.module';
import { MinecraftVersionsModule } from './minecraft-versions/minecraft-versions.module';

export const { ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    UsersModule,
    AuthModule,
    MessageModule,
    FriendshipModule,
    PostModule,
    CommentModule,
    ServerModule,
    ModsModule,
    ModpacksModule,
    MinecraftVersionsModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
