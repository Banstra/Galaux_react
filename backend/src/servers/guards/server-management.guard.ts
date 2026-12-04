import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ServerOwnerRole, UserAction, UserRole } from '@galaux/core-types';
import { Repository } from 'typeorm';
import { AuditService } from '../../audit/audit.service';
import { ServerOwnersEntity } from '../../typeorm/entities/ServerOwners.entity';

@Injectable()
export class ServerManagementGuard implements CanActivate {
  constructor(
    @InjectRepository(ServerOwnersEntity)
    private readonly serverOwnersRepository: Repository<ServerOwnersEntity>,
    private readonly auditService: AuditService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (user?.roles?.includes(UserRole.ADMIN)) {
      return true;
    }

    const serverId = Number(request.params.id);
    if (!Number.isInteger(serverId) || serverId < 1) {
      await this.recordAccessDenied(request, 'invalid_server_id', null);
      throw new BadRequestException('Invalid server ID');
    }

    const userId = Number(user?.id);
    if (!Number.isInteger(userId) || userId < 1) {
      await this.recordAccessDenied(
        request,
        'authenticated_user_required',
        serverId,
      );
      throw new ForbiddenException('Authenticated user is required');
    }

    const ownership = await this.serverOwnersRepository.findOne({
      where: {
        serverId,
        userId,
        role: ServerOwnerRole.OWNER,
      },
    });

    if (!ownership) {
      await this.recordAccessDenied(request, 'permission_denied', serverId);
      throw new ForbiddenException(
        'You do not have permission to manage this server',
      );
    }

    return true;
  }

  private async recordAccessDenied(
    request: {
      user?: { id?: number };
      method?: string;
      ip?: string;
      get?: (header: string) => string | undefined;
    },
    reason: string,
    serverId: number | null,
  ): Promise<void> {
    const parsedUserId = Number(request.user?.id);
    const userId =
      Number.isInteger(parsedUserId) && parsedUserId > 0 ? parsedUserId : null;

    await this.auditService.record({
      userId,
      action: UserAction.SERVER_ACCESS_DENIED,
      details: {
        outcome: 'failure',
        reason,
        serverId,
        method: request.method ?? null,
      },
      actorUserId: userId,
      ipAddress: request.ip ?? null,
      userAgent: request.get?.('user-agent') ?? null,
    });
  }
}
