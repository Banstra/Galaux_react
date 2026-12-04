import { Module } from '@nestjs/common';
import { FriendshipService } from './service/friendship.service';
import { FriendshipController } from './controller/friendship.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FriendshipsEntity } from '../typeorm/entities/Friendships.entity';
import { UsersEntity } from '../typeorm/entities/Users.entity';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    AuditModule,
    TypeOrmModule.forFeature([FriendshipsEntity, UsersEntity]),
  ],
  providers: [FriendshipService],
  controllers: [FriendshipController],
})
export class FriendshipModule {}
