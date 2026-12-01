import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MessagesEntity } from '../typeorm/entities/Messages.entity';
import { UsersEntity } from '../typeorm/entities/Users.entity';

import { MessageService } from './service/message.service';
import { MessageController } from './controller/message.controller';

@Module({
  imports: [

    TypeOrmModule.forFeature([MessagesEntity, UsersEntity]),
  ],
  providers: [MessageService],
  controllers: [MessageController],
  exports: [MessageService],
})
export class MessageModule { }
