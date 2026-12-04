import { UserAction } from '@galaux/core-types';
import * as argon2 from 'argon2';
import { AuditService } from '../../audit/audit.service';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { UserService } from './user.service';

jest.mock('argon2', () => ({
  hash: jest.fn(),
  verify: jest.fn(),
}));

describe('UserService registration audit', () => {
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
      {} as never,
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
});
