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
} from '@galaux/core-types';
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
  ) {}

  async createServer(createServerDto: CreateServerDto): Promise<ServersEntity> {
    const existingServer = await this.serverRepository.findOne({
      where: { ip: createServerDto.ip },
    });
    if (existingServer) {
      throw new BadRequestException('Server with this IP already exists');
    }

    await this.ensureMcVersionExists(createServerDto.mcVersionId);

    const server = this.serverRepository.create({
      name: createServerDto.name,
      ip: createServerDto.ip,
      status: createServerDto.status ?? 'offline',
      description: createServerDto.description ?? null,
      isWhitelist: createServerDto.isWhitelist ?? false,
      mcVersionId: createServerDto.mcVersionId,
    });

    const savedServer = await this.serverRepository.save(server);
    return this.findById(savedServer.id);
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
    const server = await this.serverRepository.findOne({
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

  async updateServer(
    id: number,
    updateServerDto: UpdateServerDto,
  ): Promise<ServersEntity> {
    const server = await this.findById(id);

    if (updateServerDto.ip !== undefined && updateServerDto.ip !== server.ip) {
      const existingServer = await this.serverRepository.findOne({
        where: { ip: updateServerDto.ip },
      });
      if (existingServer) {
        throw new BadRequestException('Server with this IP already exists');
      }
    }

    if (updateServerDto.mcVersionId !== undefined) {
      await this.ensureMcVersionExists(updateServerDto.mcVersionId);
    }

    if (updateServerDto.name !== undefined) server.name = updateServerDto.name;
    if (updateServerDto.ip !== undefined) server.ip = updateServerDto.ip;
    if (updateServerDto.status !== undefined)
      server.status = updateServerDto.status;
    if (updateServerDto.description !== undefined)
      server.description = updateServerDto.description;
    if (updateServerDto.isWhitelist !== undefined)
      server.isWhitelist = updateServerDto.isWhitelist;
    if (updateServerDto.mcVersionId !== undefined)
      server.mcVersionId = updateServerDto.mcVersionId;

    await this.serverRepository.save(server);
    return this.findById(server.id);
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

  async deleteServer(id: number): Promise<{ message: string }> {
    const server = await this.findById(id);

    await this.serverRepository.remove(server);
    return { message: 'Server deleted successfully' };
  }

  private async ensureMcVersionExists(mcVersionId: number): Promise<void> {
    const mcVersion = await this.mcVersionRepository.findOne({
      where: { id: mcVersionId },
    });
    if (!mcVersion) {
      throw new NotFoundException(
        `Minecraft version with ID ${mcVersionId} not found`,
      );
    }
  }
}
