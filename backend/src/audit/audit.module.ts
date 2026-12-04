import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserLogsEntity } from '../typeorm/entities/UserLogs.entity';
import { AuditService } from './audit.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserLogsEntity])],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
