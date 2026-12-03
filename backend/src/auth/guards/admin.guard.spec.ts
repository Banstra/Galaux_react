import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { UserRole } from '@galaux/core-types';
import { AdminGuard } from './admin.guard';

describe('AdminGuard', () => {
  const guard = new AdminGuard();

  const contextWithRoles = (roles: UserRole[] | undefined) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ user: roles ? { roles } : undefined }),
      }),
    }) as ExecutionContext;

  it('allows requests with ADMIN among the authenticated token roles', () => {
    expect(
      guard.canActivate(
        contextWithRoles([UserRole.PLAYER, UserRole.ADMIN]),
      ),
    ).toBe(true);
  });

  it('rejects requests without ADMIN role', () => {
    expect(() =>
      guard.canActivate(contextWithRoles([UserRole.PLAYER, UserRole.MODERATOR])),
    ).toThrow(ForbiddenException);
  });

  it('rejects requests without authenticated roles', () => {
    expect(() => guard.canActivate(contextWithRoles(undefined))).toThrow(
      ForbiddenException,
    );
  });
});
