import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FriendshipsEntity } from '../../typeorm/entities/Friendships.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { FriendshipStatus, UserAction } from '@galaux/core-types';
import { AuditRequestContext, AuditService } from '../../audit/audit.service';

@Injectable()
export class FriendshipService {
  constructor(
    @InjectRepository(FriendshipsEntity)
    private friendshipRepo: Repository<FriendshipsEntity>,
    private auditService: AuditService,
  ) {}

  async deleteFriend(
    userId: number,
    friendId: number,
    context: AuditRequestContext = {},
  ) {
    if (userId === friendId) {
      throw new BadRequestException(
        'You cannot delete yourself from friends list',
      );
    }

    return this.friendshipRepo.manager.transaction(async (manager) => {
      const friendshipsRepository = manager.getRepository(FriendshipsEntity);
      const existing = await friendshipsRepository.findOne({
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

      await friendshipsRepository.remove(existing);
      await this.auditService.record(
        {
          userId: friendId,
          action: UserAction.FRIEND_REMOVE,
          details: {
            outcome: 'success',
            friendshipId: existing.id,
            requesterId: existing.requesterId,
            addresseeId: existing.addresseeId,
          },
          ...context,
          actorUserId: context.actorUserId ?? userId,
        },
        manager,
      );
      return { message: 'Friend deleted successfully' };
    });
  }

  async sendRequest(
    requesterId: number,
    addresseeId: number,
    context: AuditRequestContext = {},
  ) {
    if (requesterId === addresseeId) {
      throw new BadRequestException('You cannot friend yourself');
    }

    return this.friendshipRepo.manager.transaction(async (manager) => {
      const friendshipsRepository = manager.getRepository(FriendshipsEntity);
      const usersRepository = manager.getRepository(UsersEntity);
      const existing = await friendshipsRepository.findOne({
        where: [
          { requesterId, addresseeId },
          { requesterId: addresseeId, addresseeId: requesterId },
        ],
      });

      if (existing) {
        throw new BadRequestException(
          'Friendship request already exists or you are already friends',
        );
      }

      const requester = await usersRepository.findOne({
        where: { id: requesterId },
      });
      if (!requester) throw new NotFoundException('Requester not found');

      const addressee = await usersRepository.findOne({
        where: { id: addresseeId },
      });
      if (!addressee) throw new NotFoundException('Addressee not found');

      const friendship = friendshipsRepository.create({
        requester,
        addressee,
        status: FriendshipStatus.PENDING,
      });
      const savedFriendship = await friendshipsRepository.save(friendship);

      await this.auditService.record(
        {
          userId: addresseeId,
          action: UserAction.FRIEND_REQUEST,
          details: {
            outcome: 'success',
            friendshipId: savedFriendship.id,
            requesterId,
            addresseeId,
            status: FriendshipStatus.PENDING,
          },
          ...context,
          actorUserId: context.actorUserId ?? requesterId,
        },
        manager,
      );

      const friendshipWithUsers = await friendshipsRepository.findOne({
        where: { id: savedFriendship.id },
        relations: {
          requester: { userCustoms: true },
          addressee: { userCustoms: true },
        },
      });
      if (!friendshipWithUsers) {
        throw new NotFoundException('Friendship not found after creation');
      }
      return friendshipWithUsers;
    });
  }

  async updateStatus(
    requesterId: number,
    addresseeId: number,
    status: FriendshipStatus,
    context: AuditRequestContext = {},
  ) {
    const actionByStatus: Partial<Record<FriendshipStatus, UserAction>> = {
      [FriendshipStatus.ACCEPTED]: UserAction.FRIEND_ACCEPT,
      [FriendshipStatus.DECLINED]: UserAction.FRIEND_DECLINE,
      [FriendshipStatus.BLOCKED]: UserAction.FRIEND_BLOCK,
    };
    const action = actionByStatus[status];
    if (!action) {
      throw new BadRequestException('Invalid friendship response status');
    }

    return this.friendshipRepo.manager.transaction(async (manager) => {
      const friendshipsRepository = manager.getRepository(FriendshipsEntity);
      const friendship = await friendshipsRepository.findOne({
        where: { requesterId, addresseeId },
      });

      if (!friendship) {
        throw new NotFoundException('Friendship request not found');
      }

      if (friendship.status === status) return friendship;

      const previousStatus = friendship.status;
      friendship.status = status;
      const updatedFriendship = await friendshipsRepository.save(friendship);

      await this.auditService.record(
        {
          userId: requesterId,
          action,
          details: {
            outcome: 'success',
            friendshipId: friendship.id,
            requesterId,
            addresseeId,
            previousStatus,
            status,
          },
          ...context,
          actorUserId: context.actorUserId ?? addresseeId,
        },
        manager,
      );

      return updatedFriendship;
    });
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
