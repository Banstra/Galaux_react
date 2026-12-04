import { BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserAction } from '@galaux/core-types';
import * as argon2 from 'argon2';
import { AuditService } from '../../audit/audit.service';
import { UserService } from '../../users/service/user.service';
import { AuthService } from './auth.service';

jest.mock('argon2', () => ({
  hash: jest.fn(),
  verify: jest.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let usersService: jest.Mocked<Pick<UserService, 'findByUsername'>>;
  let jwtService: jest.Mocked<Pick<JwtService, 'sign'>>;
  let auditService: jest.Mocked<Pick<AuditService, 'record'>>;

  beforeEach(() => {
    usersService = {
      findByUsername: jest.fn(),
    };
    jwtService = {
      sign: jest.fn().mockReturnValue('signed-token'),
    };
    auditService = {
      record: jest.fn().mockResolvedValue(undefined),
    };

    service = new AuthService(
      usersService as unknown as UserService,
      jwtService as unknown as JwtService,
      auditService as unknown as AuditService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('records a successful login without storing credentials', async () => {
    const user = { id: 12, username: 'test-user', roles: [] };
    const context = {
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    };

    const result = await service.login(user, context);

    expect(result.access_token).toBe('signed-token');
    expect(auditService.record).toHaveBeenCalledWith({
      userId: 12,
      action: UserAction.LOGIN,
      details: { outcome: 'success' },
      ...context,
    });
    expect(JSON.stringify(auditService.record.mock.calls)).not.toContain(
      'password',
    );
  });

  it('records a failed login for an unknown username', async () => {
    usersService.findByUsername.mockResolvedValue(null);
    const context = { ipAddress: '127.0.0.1', userAgent: 'test-agent' };

    await expect(
      service.validateUser('missing-user', 'wrong-password', context),
    ).rejects.toThrow(BadRequestException);

    expect(auditService.record).toHaveBeenCalledWith({
      userId: null,
      action: UserAction.LOGIN,
      details: {
        outcome: 'failure',
        reason: 'invalid_credentials',
        username: 'missing-user',
      },
      ...context,
    });
  });

  it('does not record a failed event for valid credentials', async () => {
    usersService.findByUsername.mockResolvedValue({
      id: 8,
      username: 'test-user',
      passwordHash: 'stored-hash',
      userRoles: [],
    } as never);
    jest.mocked(argon2.verify).mockResolvedValue(true);

    await expect(
      service.validateUser('test-user', 'correct-password'),
    ).resolves.toEqual({
      id: 8,
      username: 'test-user',
      roles: [],
    });

    expect(auditService.record).not.toHaveBeenCalled();
  });

  it('records a failed login for an incorrect password', async () => {
    usersService.findByUsername.mockResolvedValue({
      id: 7,
      username: 'test-user',
      passwordHash: 'stored-hash',
      userRoles: [],
    } as never);
    jest.mocked(argon2.verify).mockResolvedValue(false);

    await expect(
      service.validateUser('test-user', 'wrong-password'),
    ).rejects.toThrow(BadRequestException);

    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 7,
        action: UserAction.LOGIN,
        details: { outcome: 'failure', reason: 'invalid_credentials' },
      }),
    );
    expect(JSON.stringify(auditService.record.mock.calls)).not.toContain(
      'wrong-password',
    );
  });

  it('records logout for the authenticated user', async () => {
    await service.logout(14, { ipAddress: '127.0.0.1' });

    expect(auditService.record).toHaveBeenCalledWith({
      userId: 14,
      action: UserAction.LOGOUT,
      ipAddress: '127.0.0.1',
    });
  });
});
