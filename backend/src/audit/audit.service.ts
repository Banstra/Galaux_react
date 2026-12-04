import { Injectable } from '@nestjs/common';
import { UserAction } from '@galaux/core-types';
import { EntityManager, Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { UserLogsEntity } from '../typeorm/entities/UserLogs.entity';

export interface AuditRequestContext {
  actorUserId?: number | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface AuditEvent extends AuditRequestContext {
  userId: number | null;
  action: UserAction;
  details?: Record<string, unknown> | null;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(UserLogsEntity)
    private readonly userLogsRepository: Repository<UserLogsEntity>,
  ) {}

  async record(event: AuditEvent, manager?: EntityManager): Promise<void> {
    const repository =
      manager?.getRepository(UserLogsEntity) ?? this.userLogsRepository;
    await repository.insert({
      userId: event.userId,
      action: event.action,
      details: {
        ...event.details,
        actorUserId: event.actorUserId ?? event.userId,
      },
      ipAddress: event.ipAddress ?? null,
      userAgent: event.userAgent ?? null,
    });
  }
}
