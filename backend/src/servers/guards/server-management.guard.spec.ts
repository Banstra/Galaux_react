import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { ServerOwnerRole, UserRole } from '@galaux/core-types';
import { Repository } from 'typeorm';
import { ServerOwnersEntity } from '../../typeorm/entities/ServerOwners.entity';
import { ServerManagementGuard } from './server-management.guard';

describe('ServerManagementGuard', () => {
  const findOne = jest.fn();
  const serverOwnersRepository = {
    findOne,
  } as unknown as Repository<ServerOwnersEntity>;
  const guard = new ServerManagementGuard(serverOwnersRepository);

  const contextWith = (request: object) =>
    ({
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    }) as ExecutionContext;

  beforeEach(() => {
    findOne.mockReset();
  });

  it('allows admins without querying server ownership', async () => {
    const context = contextWith({
      user: { id: 1, roles: [UserRole.ADMIN] },
      params: {},
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(findOne).not.toHaveBeenCalled();
  });

  it('allows an owner of the requested server', async () => {
    findOne.mockResolvedValue({
      serverId: 7,
      userId: 3,
      role: ServerOwnerRole.OWNER,
    });

    const context = contextWith({
      user: { id: 3, roles: [UserRole.PLAYER] },
      params: { id: '7' },
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(findOne).toHaveBeenCalledWith({
      where: { serverId: 7, userId: 3, role: ServerOwnerRole.OWNER },
    });
  });

  it('rejects users without owner access', async () => {
    findOne.mockResolvedValue(null);

    const context = contextWith({
      user: { id: 3, roles: [UserRole.PLAYER] },
      params: { id: '7' },
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects invalid server IDs', async () => {
    const context = contextWith({
      user: { id: 3, roles: [UserRole.PLAYER] },
      params: { id: 'invalid' },
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      BadRequestException,
    );
    expect(findOne).not.toHaveBeenCalled();
  });
});
