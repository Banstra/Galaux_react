import { UserAction } from '@galaux/core-types';
import * as argon2 from 'argon2';
import { AuditService } from '../../audit/audit.service';
import { UserCustomsEntity } from '../../typeorm/entities/UserCustoms.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { UserService } from './user.service';

jest.mock('argon2', () => ({
  hash: jest.fn(),
  verify: jest.fn(),
}));

describe('UserService audit events', () => {
  it('writes the registration event in the same transaction as user creation', async () => {
    const savedUser = { id: 21 } as UsersEntity;
    const transactionalUsersRepository = {
      create: jest.fn((user: Partial<UsersEntity>) => user),
      save: jest.fn().mockResolvedValue(savedUser),
    };
    const manager = {
      getRepository: jest.fn().mockReturnValue(transactionalUsersRepository),
    };
    const userRepository = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(savedUser),
      manager: {
        transaction: jest.fn(
          async (
            callback: (transactionManager: typeof manager) => Promise<number>,
          ) => callback(manager),
        ),
      },
    };
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new UserService(
      userRepository as never,
      auditService as unknown as AuditService,
    );
    const requestContext = {
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    };
    jest.mocked(argon2.hash).mockResolvedValue('hashed-password');

    await expect(
      service.createUser(
        {
          username: 'new-user',
          email: 'new-user@example.test',
          password: 'password-for-test',
        } as never,
        requestContext,
      ),
    ).resolves.toBe(savedUser);

    expect(userRepository.manager.transaction).toHaveBeenCalledTimes(1);
    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: savedUser.id,
        action: UserAction.REGISTER,
        details: { outcome: 'success' },
        ...requestContext,
      },
      manager,
    );
  });

  it('audits changed profile fields and records the acting administrator', async () => {
    const user = {
      id: 21,
      displayName: 'Old name',
      profileInfo: null,
      telegramLink: null,
      discordLink: null,
      userCustoms: {
        userId: 21,
        avatarUrl: null,
        skinUrl: null,
        bio: null,
        activeBanner: null,
      },
    } as unknown as UsersEntity;
    const updatedUser = user;
    const savedCustoms = {
      userId: 21,
      avatarUrl: 'https://example.test/avatar.png',
      skinUrl: null,
      bio: null,
      activeBanner: { id: 4 },
    } as UserCustomsEntity;
    const usersRepository = {
      findOne: jest.fn().mockResolvedValue(user),
      save: jest.fn().mockImplementation(async (entity: UsersEntity) => entity),
    };
    const customsRepository = {
      create: jest.fn(),
      save: jest.fn().mockResolvedValue(savedCustoms),
    };
    const bannersRepository = {
      findOne: jest.fn().mockResolvedValue({ id: 4 }),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === UsersEntity) return usersRepository;
        if (entity === UserCustomsEntity) return customsRepository;
        return bannersRepository;
      }),
    };
    const repositoryManager = {
      transaction: jest.fn(
        async (
          callback: (
            transactionManager: typeof manager,
          ) => Promise<UsersEntity>,
        ) => callback(manager),
      ),
    };
    const auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };
    const service = new UserService(
      { manager: repositoryManager } as never,
      auditService as unknown as AuditService,
    );

    await expect(
      service.updateProfile(
        21,
        {
          displayName: 'New name',
          avatarUrl: 'https://example.test/avatar.png',
          activeBannerId: 4,
        },
        { actorUserId: 99, ipAddress: '127.0.0.1' },
      ),
    ).resolves.toBe(updatedUser);

    expect(user.displayName).toBe('New name');
    expect(customsRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        avatarUrl: 'https://example.test/avatar.png',
        activeBanner: { id: 4 },
      }),
    );
    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: 21,
        action: UserAction.PROFILE_UPDATE,
        details: {
          changedFields: ['displayName', 'avatarUrl', 'activeBannerId'],
        },
        actorUserId: 99,
        ipAddress: '127.0.0.1',
      },
      manager,
    );
  });
});
