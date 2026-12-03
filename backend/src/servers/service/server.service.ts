import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ServersEntity } from '../../typeorm/entities/Servers.entity';
import { McVersionsEntity } from '../../typeorm/entities/McVersions.entity';
import { ModpacksEntity } from '../../typeorm/entities/Modpacks.entity';
import { AssignServerModpackDto } from '../dto/AssignServerModpack.dto';
import { CreateServerDto } from '../dto/CreateServer.dto';
import { UpdateServerDto } from '../dto/UpdateServer.dto';

@Injectable()
export class ServerService {
  constructor(
    @InjectRepository(ServersEntity)
    private serverRepository: Repository<ServersEntity>,
    @InjectRepository(McVersionsEntity)
    private mcVersionRepository: Repository<McVersionsEntity>,
    @InjectRepository(ModpacksEntity)
    private modpackRepository: Repository<ModpacksEntity>,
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
        modpack: { modpackMods: { mod: true } },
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
        modpack: { modpackMods: { mod: true } },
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
