import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MessagesEntity } from '../../typeorm/entities/Messages.entity';
import { Repository } from 'typeorm';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { CreateMessageDto } from '../dto/CreateMessage.dto';
import {
  MessageResponseDto,

} from '../dto/MessageResponse.dto';
import { PaginatedMessageResponseDto } from '../dto/PaginatedMessageResponse.dto';

@Injectable()
export class MessageService {
  constructor(
    @InjectRepository(MessagesEntity)
    private messageRepo: Repository<MessagesEntity>,
    @InjectRepository(UsersEntity)
    private userRepo: Repository<UsersEntity>,
  ) {}

  async sendMessage(
    senderId: string,
    createMessageDto: CreateMessageDto,
  ): Promise<MessageResponseDto> {
    const receiverExists = await this.userRepo.exists({
      where: { id: createMessageDto.receiverId },
    });
    if (!receiverExists) {
      throw new NotFoundException(
        `User with ID ${createMessageDto.receiverId} not found`,
      );
    }

    const message = this.messageRepo.create({
      senderId: senderId,
      receiverId: createMessageDto.receiverId,
      content: createMessageDto.content,
    });

    const savedMessage = await this.messageRepo.save(message);

    return {
      id: savedMessage.id,
      senderId: savedMessage.senderId,
      receiverId: savedMessage.receiverId,
      content: savedMessage.content,
      readAt: savedMessage.readAt,
      createdAt: savedMessage.createdAt,
    };
  }

  async getConversation(
    userId: string,
    otherUserId: string,
    page = 1,
    limit = 30,
  ): Promise<PaginatedMessageResponseDto> {
    const total = await this.messageRepo
      .createQueryBuilder('message')
      .where(
        '(message.senderId = :userId AND message.receiverId = :otherUserId) OR (message.senderId = :otherUserId AND message.receiverId = :userId)',
        { userId, otherUserId },
      )
      .getCount();
    const messages = await this.messageRepo
      .createQueryBuilder('message')
      .where(
        '(message.senderId = :userId AND message.receiverId = :otherUserId) OR (message.senderId = :otherUserId AND message.receiverId = :userId)',
        { userId, otherUserId },
      )
      .orderBy('message.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    const data = messages.map((msg) => ({
      id: msg.id,
      senderId: msg.senderId,
      receiverId: msg.receiverId,
      content: msg.content,
      readAt: msg.readAt,
      createdAt: msg.createdAt,
    }));

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async markAsRead(userId: string, messageId: string) {
    const result = await this.messageRepo.update(
      { id: messageId, receiverId: userId }, // Используем receiverId вместо связи
      { readAt: new Date() },
    );

    if (result.affected === 0) {
      throw new NotFoundException(
        `Message with ID ${messageId} not found or you are not the receiver`,
      );
    }

    return { success: true };
  }
}
