import { UserAction } from '@galaux/core-types';
import { AuditService } from '../../audit/audit.service';
import { McVersionsEntity } from '../../typeorm/entities/McVersions.entity';
import { ServersEntity } from '../../typeorm/entities/Servers.entity';
import { ServerService } from './server.service';

describe('ServerService audit events', () => {
  const makeTransaction = (manager: { getRepository: jest.Mock }) => ({
    transaction: jest.fn(
      async (
        callback: (transactionManager: typeof manager) => Promise<unknown>,
      ) => callback(manager),
    ),
  });

  const makeService = (
    serverRepository: { manager: ReturnType<typeof makeTransaction> },
    auditService: { record: jest.Mock },
  ) =>
    new ServerService(
      serverRepository as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      auditService as unknown as AuditService,
    );

  it('audits a server creation in the same transaction', async () => {
    const savedServer = { id: 12 } as ServersEntity;
    const serverWithRelations = { id: 12, name: 'Survival' } as ServersEntity;
    const serverTransactionRepository = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(serverWithRelations),
      create: jest.fn().mockReturnValue({ id: 12 }),
      save: jest.fn().mockResolvedValue(savedServer),
    };
    const mcVersionRepository = {
      findOne: jest.fn().mockResolvedValue({ id: 3 } as McVersionsEntity),
    };
    const manager = {
      getRepository: jest.fn((entity: unknown) =>
        entity === ServersEntity
          ? serverTransactionRepository
          : mcVersionRepository,
      ),
    };
    const transaction = makeTransaction(manager);
    const serverRepository = { manager: transaction };
    const auditService = { record: jest.fn().mockResolvedValue(undefined) };
    const service = makeService(serverRepository, auditService);

    await expect(
      service.createServer(
        {
          name: 'Survival',
          ip: 'play.example.test',
          mcVersionId: 3,
        },
        { actorUserId: 8, ipAddress: '127.0.0.1' },
      ),
    ).resolves.toBe(serverWithRelations);

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: 8,
        action: UserAction.SERVER_CREATE,
        details: { outcome: 'success', serverId: 12 },
        actorUserId: 8,
        ipAddress: '127.0.0.1',
      },
      manager,
    );
  });

  it('records only the changed server fields', async () => {
    const server = {
      id: 12,
      name: 'Survival',
      ip: 'play.example.test',
      status: 'offline',
      description: null,
      isWhitelist: false,
      mcVersionId: 3,
    } as ServersEntity;
    const serverTransactionRepository = {
      findOne: jest
        .fn()
        .mockResolvedValueOnce(server)
        .mockResolvedValueOnce(server),
      save: jest
        .fn()
        .mockImplementation((updated: ServersEntity) =>
          Promise.resolve(updated),
        ),
    };
    const manager = {
      getRepository: jest.fn().mockReturnValue(serverTransactionRepository),
    };
    const transaction = makeTransaction(manager);
    const serverRepository = { manager: transaction };
    const auditService = { record: jest.fn().mockResolvedValue(undefined) };
    const service = makeService(serverRepository, auditService);

    await service.updateServer(12, { name: 'New name' }, { actorUserId: 8 });

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: 8,
        action: UserAction.SERVER_UPDATE,
        details: {
          outcome: 'success',
          serverId: 12,
          changedFields: ['name'],
        },
        actorUserId: 8,
      },
      manager,
    );
  });

  it('audits a server deletion in the same transaction', async () => {
    const server = { id: 12 } as ServersEntity;
    const serverTransactionRepository = {
      findOne: jest.fn().mockResolvedValue(server),
      remove: jest.fn().mockResolvedValue(server),
    };
    const manager = {
      getRepository: jest.fn().mockReturnValue(serverTransactionRepository),
    };
    const transaction = makeTransaction(manager);
    const serverRepository = { manager: transaction };
    const auditService = { record: jest.fn().mockResolvedValue(undefined) };
    const service = makeService(serverRepository, auditService);

    await expect(service.deleteServer(12, { actorUserId: 8 })).resolves.toEqual(
      { message: 'Server deleted successfully' },
    );

    expect(auditService.record).toHaveBeenCalledWith(
      {
        userId: 8,
        action: UserAction.SERVER_DELETE,
        details: { outcome: 'success', serverId: 12 },
        actorUserId: 8,
      },
      manager,
    );
  });
});
