import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { UserAction, UserRole } from '@galaux/core-types';
import { AuditService } from '../../audit/audit.service';
import { ServerAdminGuard } from './server-admin.guard';

describe('ServerAdminGuard', () => {
  const record = jest.fn();
  const guard = new ServerAdminGuard({
    record,
  } as unknown as AuditService);

  const contextWith = (request: object) =>
    ({
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    }) as ExecutionContext;

  beforeEach(() => {
    record.mockReset();
  });

  it('allows admins without writing an access-denied event', async () => {
    const context = contextWith({
      user: { id: 1, roles: [UserRole.ADMIN] },
    });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(record).not.toHaveBeenCalled();
  });

  it('audits non-admin access denial before rejecting the request', async () => {
    record.mockResolvedValue(undefined);
    const context = contextWith({
      user: { id: 3, roles: [UserRole.PLAYER] },
      method: 'POST',
      ip: '127.0.0.1',
      get: () => 'test-agent',
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
    expect(record).toHaveBeenCalledWith({
      userId: 3,
      action: UserAction.SERVER_ACCESS_DENIED,
      details: {
        outcome: 'failure',
        reason: 'admin_required',
        method: 'POST',
      },
      actorUserId: 3,
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    });
  });
});
