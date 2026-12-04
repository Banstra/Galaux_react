import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import {
  ServerOwnerRole,
  ServerShopDetailsDto,
  UserAction,
} from '@galaux/core-types';
import { AuditRequestContext, AuditService } from '../../audit/audit.service';
import { ServersEntity } from '../../typeorm/entities/Servers.entity';
import { McVersionsEntity } from '../../typeorm/entities/McVersions.entity';
import { ModpacksEntity } from '../../typeorm/entities/Modpacks.entity';
import { ServerOwnersEntity } from '../../typeorm/entities/ServerOwners.entity';
import { ShopsEntity } from '../../typeorm/entities/Shops.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { CreateServerMemberDto } from '../dto/CreateServerMember.dto';
import { AssignServerModpackDto } from '../dto/AssignServerModpack.dto';
import { CreateServerShopDto } from '../dto/CreateServerShop.dto';
import { CreateServerDto } from '../dto/CreateServer.dto';
import { UpdateServerDto } from '../dto/UpdateServer.dto';
import { UpdateServerShopDto } from '../dto/UpdateServerShop.dto';

@Injectable()
export class ServerService {
  constructor(
    @InjectRepository(ServersEntity)
    private serverRepository: Repository<ServersEntity>,
    @InjectRepository(McVersionsEntity)
    private mcVersionRepository: Repository<McVersionsEntity>,
    @InjectRepository(ModpacksEntity)
    private modpackRepository: Repository<ModpacksEntity>,
    @InjectRepository(ServerOwnersEntity)
    private serverOwnersRepository: Repository<ServerOwnersEntity>,
    @InjectRepository(UsersEntity)
    private usersRepository: Repository<UsersEntity>,
    @InjectRepository(ShopsEntity)
    private shopsRepository: Repository<ShopsEntity>,
    private auditService: AuditService,
  ) {}

  async createServer(
    createServerDto: CreateServerDto,
    context: AuditRequestContext = {},
  ): Promise<ServersEntity> {
    return this.serverRepository.manager.transaction(async (manager) => {
      const serverRepository = manager.getRepository(ServersEntity);
      const mcVersionRepository = manager.getRepository(McVersionsEntity);
      const existingServer = await serverRepository.findOne({
        where: { ip: createServerDto.ip },
      });
      if (existingServer) {
        throw new BadRequestException('Server with this IP already exists');
      }

      await this.ensureMcVersionExists(
        createServerDto.mcVersionId,
        mcVersionRepository,
      );

      const server = serverRepository.create({
        name: createServerDto.name,
        ip: createServerDto.ip,
        status: createServerDto.status ?? 'offline',
        description: createServerDto.description ?? null,
        isWhitelist: createServerDto.isWhitelist ?? false,
        mcVersionId: createServerDto.mcVersionId,
      });

      const savedServer = await serverRepository.save(server);
      await this.auditService.record(
        {
          userId: context.actorUserId ?? null,
          action: UserAction.SERVER_CREATE,
          details: {
            outcome: 'success',
            serverId: savedServer.id,
          },
          ...context,
          actorUserId: context.actorUserId ?? null,
        },
        manager,
      );

      return this.loadServer(serverRepository, savedServer.id);
    });
  }

  async findAll(page = 1, limit = 20) {
    const [servers, total] = await this.serverRepository.findAndCount({
      relations: {
        mcVersion: true,
        serverOwners: { user: { userCustoms: true } },
        serverStats: true,
        modpack: { modpackMods: true },
        shop: true,
      },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { data: servers, total, page, limit };
  }

  async findById(id: number): Promise<ServersEntity> {
    return this.loadServer(this.serverRepository, id);
  }

  async updateServer(
    id: number,
    updateServerDto: UpdateServerDto,
    context: AuditRequestContext = {},
  ): Promise<ServersEntity> {
    return this.serverRepository.manager.transaction(async (manager) => {
      const serverRepository = manager.getRepository(ServersEntity);
      const mcVersionRepository = manager.getRepository(McVersionsEntity);
      const server = await this.loadServer(serverRepository, id);

      if (
        updateServerDto.ip !== undefined &&
        updateServerDto.ip !== server.ip
      ) {
        const existingServer = await serverRepository.findOne({
          where: { ip: updateServerDto.ip },
        });
        if (existingServer) {
          throw new BadRequestException('Server with this IP already exists');
        }
      }

      if (updateServerDto.mcVersionId !== undefined) {
        await this.ensureMcVersionExists(
          updateServerDto.mcVersionId,
          mcVersionRepository,
        );
      }

      const changedFields: string[] = [];
      if (
        updateServerDto.name !== undefined &&
        updateServerDto.name !== server.name
      ) {
        server.name = updateServerDto.name;
        changedFields.push('name');
      }
      if (
        updateServerDto.ip !== undefined &&
        updateServerDto.ip !== server.ip
      ) {
        server.ip = updateServerDto.ip;
        changedFields.push('ip');
      }
      if (
        updateServerDto.status !== undefined &&
        updateServerDto.status !== server.status
      ) {
        server.status = updateServerDto.status;
        changedFields.push('status');
      }
      if (
        updateServerDto.description !== undefined &&
        updateServerDto.description !== server.description
      ) {
        server.description = updateServerDto.description;
        changedFields.push('description');
      }
      if (
        updateServerDto.isWhitelist !== undefined &&
        updateServerDto.isWhitelist !== server.isWhitelist
      ) {
        server.isWhitelist = updateServerDto.isWhitelist;
        changedFields.push('isWhitelist');
      }
      if (
        updateServerDto.mcVersionId !== undefined &&
        updateServerDto.mcVersionId !== server.mcVersionId
      ) {
        server.mcVersionId = updateServerDto.mcVersionId;
        changedFields.push('mcVersionId');
      }

      await serverRepository.save(server);

      if (changedFields.length > 0) {
        await this.auditService.record(
          {
            userId: context.actorUserId ?? null,
            action: UserAction.SERVER_UPDATE,
            details: {
              outcome: 'success',
              serverId: server.id,
              changedFields,
            },
            ...context,
            actorUserId: context.actorUserId ?? null,
          },
          manager,
        );
      }

      return this.loadServer(serverRepository, server.id);
    });
  }

  async deleteServer(
    id: number,
    context: AuditRequestContext = {},
  ): Promise<{ message: string }> {
    return this.serverRepository.manager.transaction(async (manager) => {
      const serverRepository = manager.getRepository(ServersEntity);
      const server = await this.loadServer(serverRepository, id);

      await serverRepository.remove(server);
      await this.auditService.record(
        {
          userId: context.actorUserId ?? null,
          action: UserAction.SERVER_DELETE,
          details: {
            outcome: 'success',
            serverId: server.id,
          },
          ...context,
          actorUserId: context.actorUserId ?? null,
        },
        manager,
      );
      return { message: 'Server deleted successfully' };
    });
  }

  private async loadServer(
    repository: Repository<ServersEntity>,
    id: number,
  ): Promise<ServersEntity> {
    const server = await repository.findOne({
      where: { id },
      relations: {
        mcVersion: true,
        serverOwners: { user: { userCustoms: true } },
        serverStats: true,
        modpack: { modpackMods: true },
        shop: true,
      },
    });

    if (!server) {
      throw new NotFoundException('Server not found');
    }
    return server;
  }

  async assignModpack(
    id: number,
    dto: AssignServerModpackDto,
  ): Promise<ServersEntity> {
    const server = await this.findById(id);

    const modpack = await this.modpackRepository.findOne({
      where: { id: dto.modpackId },
    });
    if (!modpack) {
      throw new NotFoundException('Modpack not found');
    }

    server.modpack = modpack;
    await this.serverRepository.save(server);
    return this.findById(id);
  }

  async addMember(
    serverId: number,
    dto: CreateServerMemberDto,
  ): Promise<ServersEntity> {
    await this.findById(serverId);
    const user = await this.usersRepository.findOne({
      where: { id: dto.userId },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const role = dto.role ?? ServerOwnerRole.MODERATOR;
    if (role === ServerOwnerRole.OWNER) {
      const currentOwner = await this.serverOwnersRepository.findOne({
        where: { serverId, role: ServerOwnerRole.OWNER },
      });
      if (currentOwner && currentOwner.userId !== dto.userId) {
        throw new ConflictException('This server already has an owner');
      }
    }

    const member = this.serverOwnersRepository.create({
      serverId,
      userId: dto.userId,
      role,
    });
    try {
      await this.serverOwnersRepository.save(member);
    } catch (error) {
      if (
        role === ServerOwnerRole.OWNER &&
        error instanceof QueryFailedError &&
        error.driverError.code === '23505'
      ) {
        throw new ConflictException('This server already has an owner');
      }
      throw error;
    }
    return this.findById(serverId);
  }

  async removeMember(serverId: number, userId: number): Promise<ServersEntity> {
    await this.findById(serverId);
    const member = await this.serverOwnersRepository.findOne({
      where: { serverId, userId },
    });
    if (!member) {
      throw new NotFoundException('Server team member not found');
    }

    await this.serverOwnersRepository.remove(member);
    return this.findById(serverId);
  }

  async addShop(
    serverId: number,
    dto: CreateServerShopDto,
  ): Promise<ServersEntity> {
    const server = await this.findById(serverId);
    if (server.shop) {
      throw new ConflictException('This server already has a shop');
    }

    const shop = this.shopsRepository.create({
      serverId,
      server,
      isActive: dto.isActive ?? true,
    });
    try {
      await this.shopsRepository.save(shop);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError.code === '23505'
      ) {
        throw new ConflictException('This server already has a shop');
      }
      throw error;
    }
    return this.findById(serverId);
  }

  async updateShop(
    serverId: number,
    dto: UpdateServerShopDto,
  ): Promise<ServersEntity> {
    const shop = await this.shopsRepository.findOne({
      where: { serverId },
    });
    if (!shop) {
      throw new NotFoundException('Shop not found for this server');
    }

    shop.isActive = dto.isActive;
    await this.shopsRepository.save(shop);
    return this.findById(serverId);
  }

  async getShopDetails(serverId: number): Promise<ServerShopDetailsDto> {
    const server = await this.findById(serverId);
    if (!server.shop) {
      throw new NotFoundException('Shop not found for this server');
    }

    const shop = await this.shopsRepository.findOne({
      where: { id: server.shop.id },
      relations: { products: true },
    });
    if (!shop) {
      throw new NotFoundException('Shop not found for this server');
    }

    return {
      id: shop.id,
      isActive: shop.isActive,
      createdAt: shop.createdAt.toISOString(),
      serverId,
      serverName: server.name,
      products: (shop.products ?? []).map((product) => ({
        id: product.id,
        shopId: product.shopId,
        name: product.name,
        price: Number(product.price),
        status: product.status,
        description: product.description,
        iconUrl: product.iconUrl,
      })),
    };
  }

  private async ensureMcVersionExists(
    mcVersionId: number,
    repository: Repository<McVersionsEntity> = this.mcVersionRepository,
  ): Promise<void> {
    const mcVersion = await repository.findOne({
      where: { id: mcVersionId },
    });
    if (!mcVersion) {
      throw new NotFoundException(
        `Minecraft version with ID ${mcVersionId} not found`,
      );
    }
  }
}
