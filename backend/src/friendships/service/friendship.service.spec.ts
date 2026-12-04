import { BadRequestException } from '@nestjs/common';
import { FriendshipStatus, UserAction } from '@galaux/core-types';
import { AuditService } from '../../audit/audit.service';
import { FriendshipsEntity } from '../../typeorm/entities/Friendships.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { FriendshipService } from './friendship.service';

describe('FriendshipService audit events', () => {
  const makeTransaction = (manager: { getRepository: jest.Mock }) => ({
    transaction: jest.fn(
      async (
        callback: (transactionManager: typeof manager) => Promise<unknown>,
      ) => callback(manager),
    ),
  });

  it('records a request for the addressee and attributes it to the requester', async () => {
    const requester = { id: 7 } as UsersEntity;
    const addressee = { id: 9 } as UsersEntity;
    const friendship = {
      id: 31,
      requesterId: requester.id,
      addresseeId: addressee.id,
      status: FriendshipStatus.PENDING,
    } as FriendshipsEntity;
    const friendshipsRepository = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(friendship),
      create: jest.fn((value: Partial<FriendshipsEntity>) => value),
      save: jest.fn().mockResolvedValue(friendship),
    };
    const usersRepository = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce(requester)
        .mockResolvedValueOnce(addressee),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) =>
        entity === FriendshipsEntity ? friendshipsRepository : usersRepository,
      ),
    };
    const transaction = makeTransaction(manager);
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new FriendshipService(
      { manager: transaction } as never,
      auditService as unknown as AuditService,
    );

    await expect(
      service.sendRequest(requester.id, addressee.id, {
        actorUserId: requester.id,
        ipAddress: '127.0.0.1',
      }),
    ).resolves.toBe(friendship);

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: addressee.id,
        action: UserAction.FRIEND_REQUEST,
        details: {
          outcome: 'success',
          friendshipId: friendship.id,
          requesterId: requester.id,
          addresseeId: addressee.id,
          status: FriendshipStatus.PENDING,
        },
        actorUserId: requester.id,
        ipAddress: '127.0.0.1',
      },
      manager,
    );
  });

  it('audits accepting a request with the requester as target', async () => {
    const friendship = {
      id: 31,
      requesterId: 7,
      addresseeId: 9,
      status: FriendshipStatus.PENDING,
    } as FriendshipsEntity;
    const updatedFriendship = {
      id: friendship.id,
      requesterId: friendship.requesterId,
      addresseeId: friendship.addresseeId,
      status: FriendshipStatus.ACCEPTED,
    } as FriendshipsEntity;
    const friendshipsRepository = {
      findOne: jest.fn().mockResolvedValue(friendship),
      save: jest.fn().mockResolvedValue(updatedFriendship),
    };
    const manager = {
      getRepository: jest.fn().mockReturnValue(friendshipsRepository),
    };
    const transaction = makeTransaction(manager);
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new FriendshipService(
      { manager: transaction } as never,
      auditService as unknown as AuditService,
    );

    await expect(
      service.updateStatus(
        friendship.requesterId,
        friendship.addresseeId,
        FriendshipStatus.ACCEPTED,
        { actorUserId: friendship.addresseeId },
      ),
    ).resolves.toBe(updatedFriendship);

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: friendship.requesterId,
        action: UserAction.FRIEND_ACCEPT,
        details: {
          outcome: 'success',
          friendshipId: friendship.id,
          requesterId: friendship.requesterId,
          addresseeId: friendship.addresseeId,
          previousStatus: FriendshipStatus.PENDING,
          status: FriendshipStatus.ACCEPTED,
        },
        actorUserId: friendship.addresseeId,
      },
      manager,
    );
  });

  it.each([
    {
      status: FriendshipStatus.DECLINED,
      action: UserAction.FRIEND_DECLINE,
    },
    {
      status: FriendshipStatus.BLOCKED,
      action: UserAction.FRIEND_BLOCK,
    },
  ])('audits a $status response', async ({ status, action }) => {
    const friendship = {
      id: 31,
      requesterId: 7,
      addresseeId: 9,
      status: FriendshipStatus.PENDING,
    } as FriendshipsEntity;
    const friendshipsRepository = {
      findOne: jest.fn().mockResolvedValue(friendship),
      save: jest.fn((updated: FriendshipsEntity) => Promise.resolve(updated)),
    };
    const manager = {
      getRepository: jest.fn().mockReturnValue(friendshipsRepository),
    };
    const transaction = makeTransaction(manager);
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new FriendshipService(
      { manager: transaction } as never,
      auditService as unknown as AuditService,
    );

    await service.updateStatus(7, 9, status, { actorUserId: 9 });

    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 7,
        action,
        actorUserId: 9,
        details: expect.objectContaining({
          previousStatus: FriendshipStatus.PENDING,
          status,
        }),
      }),
      manager,
    );
  });

  it('rejects PENDING as a response status', async () => {
    const manager = { getRepository: jest.fn() };
    const transaction = makeTransaction(manager);
    const auditService = { record: jest.fn() };
    const service = new FriendshipService(
      { manager: transaction } as never,
      auditService as unknown as AuditService,
    );

    await expect(
      service.updateStatus(7, 9, FriendshipStatus.PENDING),
    ).rejects.toThrow(BadRequestException);
    expect(transaction.transaction).not.toHaveBeenCalled();
    expect(auditService.record).not.toHaveBeenCalled();
  });

  it('does not save or audit a repeated status', async () => {
    const friendship = {
      id: 31,
      requesterId: 7,
      addresseeId: 9,
      status: FriendshipStatus.ACCEPTED,
    } as FriendshipsEntity;
    const friendshipsRepository = {
      findOne: jest.fn().mockResolvedValue(friendship),
      save: jest.fn(),
    };
    const manager = {
      getRepository: jest.fn().mockReturnValue(friendshipsRepository),
    };
    const transaction = makeTransaction(manager);
    const auditService = { record: jest.fn() };
    const service = new FriendshipService(
      { manager: transaction } as never,
      auditService as unknown as AuditService,
    );

    await expect(
      service.updateStatus(7, 9, FriendshipStatus.ACCEPTED),
    ).resolves.toBe(friendship);
    expect(friendshipsRepository.save).not.toHaveBeenCalled();
    expect(auditService.record).not.toHaveBeenCalled();
  });

  it('records a friendship removal against the other user', async () => {
    const friendship = {
      id: 31,
      requesterId: 7,
      addresseeId: 9,
      status: FriendshipStatus.ACCEPTED,
    } as FriendshipsEntity;
    const friendshipsRepository = {
      findOne: jest.fn().mockResolvedValue(friendship),
      remove: jest.fn().mockResolvedValue(friendship),
    };
    const manager = {
      getRepository: jest.fn().mockReturnValue(friendshipsRepository),
    };
    const transaction = makeTransaction(manager);
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new FriendshipService(
      { manager: transaction } as never,
      auditService as unknown as AuditService,
    );

    await service.deleteFriend(9, 7, { actorUserId: 9 });

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: 7,
        action: UserAction.FRIEND_REMOVE,
        details: {
          outcome: 'success',
          friendshipId: friendship.id,
          requesterId: friendship.requesterId,
          addresseeId: friendship.addresseeId,
        },
        actorUserId: 9,
      },
      manager,
    );
  });
});
