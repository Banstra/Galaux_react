import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ServerOwnerRole, UserRole } from '@galaux/core-types';
import { Repository } from 'typeorm';
import { ServerOwnersEntity } from '../../typeorm/entities/ServerOwners.entity';

@Injectable()
export class ServerManagementGuard implements CanActivate {
  constructor(
    @InjectRepository(ServerOwnersEntity)
    private readonly serverOwnersRepository: Repository<ServerOwnersEntity>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (user?.roles?.includes(UserRole.ADMIN)) {
      return true;
    }

    const serverId = Number(request.params.id);
    if (!Number.isInteger(serverId) || serverId < 1) {
      throw new BadRequestException('Invalid server ID');
    }

    const userId = Number(user?.id);
    if (!Number.isInteger(userId) || userId < 1) {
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
      throw new ForbiddenException(
        'You do not have permission to manage this server',
      );
    }

    return true;
  }
}
