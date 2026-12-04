import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { UserAction, UserRole } from '@galaux/core-types';
import { AuditService } from '../../audit/audit.service';

@Injectable()
export class ServerAdminGuard implements CanActivate {
  constructor(private readonly auditService: AuditService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    if (request.user?.roles?.includes(UserRole.ADMIN)) {
      return true;
    }

    const parsedUserId = Number(request.user?.id);
    const userId =
      Number.isInteger(parsedUserId) && parsedUserId > 0 ? parsedUserId : null;

    await this.auditService.record({
      userId,
      action: UserAction.SERVER_ACCESS_DENIED,
      details: {
        outcome: 'failure',
        reason: 'admin_required',
        method: request.method ?? null,
      },
      actorUserId: userId,
      ipAddress: request.ip ?? null,
      userAgent: request.get?.('user-agent') ?? null,
    });

    throw new ForbiddenException('Administrator access required');
  }
}
