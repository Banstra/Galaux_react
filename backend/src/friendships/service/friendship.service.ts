import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FriendshipsEntity } from '../../typeorm/entities/Friendships.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { FriendshipStatus } from '@galaux/core-types';

@Injectable()
export class FriendshipService {
  constructor(
    @InjectRepository(FriendshipsEntity)
    private friendshipRepo: Repository<FriendshipsEntity>,
    @InjectRepository(UsersEntity)
    private userRepo: Repository<UsersEntity>,
  ) {}

  async deleteFriend(userId: number, friendId: number) {
    if (userId === friendId) {
      throw new BadRequestException(
        'You cannot delete yourself from friends list',
      );
    }

    const existing = await this.friendshipRepo.findOne({
      where: [
        { requesterId: userId, addresseeId: friendId },
        { requesterId: friendId, addresseeId: userId },
      ],
    });

    if (!existing) {
      throw new NotFoundException('Friendship not found');
    }

    if (existing.status !== FriendshipStatus.ACCEPTED) {
      throw new BadRequestException('You are not friends yet');
    }

    await this.friendshipRepo.remove(existing);
    return { message: 'Friend deleted successfully' };
  }

  async sendRequest(requesterId: number, addresseeId: number) {
    if (requesterId === addresseeId) {
      throw new BadRequestException('You cannot friend yourself');
    }

    const existing = await this.friendshipRepo.findOne({
      where: [
        { requesterId: requesterId, addresseeId: addresseeId },
        { requesterId: addresseeId, addresseeId: requesterId },
      ],
    });

    if (existing) {
      throw new BadRequestException(
        'Friendship request already exists or you are already friends',
      );
    }

    const requester = await this.userRepo.findOne({
      where: { id: requesterId },
    });
    if (!requester) throw new NotFoundException(`Requester not found`);

    const addressee = await this.userRepo.findOne({
      where: { id: addresseeId },
    });
    if (!addressee) throw new NotFoundException(`Addressee not found`);

    const friendship = this.friendshipRepo.create({
      requester: requester,
      addressee: addressee,
      status: FriendshipStatus.PENDING,
    });

    await this.friendshipRepo.save(friendship);

    return this.friendshipRepo.findOne({
      where: { id: friendship.id },
      relations: {
        requester: { userCustoms: true },
        addressee: { userCustoms: true },
      },
    });
  }

  async updateStatus(
    requesterId: number,
    addresseeId: number,
    status: FriendshipStatus,
  ) {
    const friendship = await this.friendshipRepo.findOne({
      where: { requesterId, addresseeId },
    });

    if (!friendship) {
      throw new NotFoundException('Friendship request not found');
    }

    friendship.status = status;
    return this.friendshipRepo.save(friendship);
  }

  async getFriends(userId: number, page = 1, limit = 20) {
    const friendships = await this.friendshipRepo
      .createQueryBuilder('friendship')
      .innerJoinAndSelect('friendship.requester', 'requester')
      .innerJoinAndSelect('friendship.addressee', 'addressee')
      .leftJoinAndSelect('requester.userCustoms', 'requesterCustoms')
      .leftJoinAndSelect('addressee.userCustoms', 'addresseeCustoms')
      .where('friendship.status = :status', {
        status: FriendshipStatus.ACCEPTED,
      })
      .andWhere(
        '(friendship.requesterId = :userId OR friendship.addresseeId = :userId)',
        { userId },
      )
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();
    return friendships.map((f) =>
      f.requester.id === userId ? f.addressee : f.requester,
    );
  }
}
