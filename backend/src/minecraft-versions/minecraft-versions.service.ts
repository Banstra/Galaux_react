import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { McVersionsEntity } from '../typeorm/entities/McVersions.entity';
import { CreateMcVersionDto } from './dto/CreateMcVersion.dto';
import { UpdateMcVersionDto } from './dto/UpdateMcVersion.dto';

@Injectable()
export class MinecraftVersionsService {
  constructor(
    @InjectRepository(McVersionsEntity)
    private readonly versionsRepository: Repository<McVersionsEntity>,
  ) {}

  async findAll(page = 1, limit = 20) {
    const [data, total] = await this.versionsRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { id: 'DESC' },
    });

    return { data, total, page, limit };
  }

  async findById(id: number): Promise<McVersionsEntity> {
    const version = await this.versionsRepository.findOne({ where: { id } });
    if (!version) {
      throw new NotFoundException('Minecraft version not found');
    }

    return version;
  }

  async create(dto: CreateMcVersionDto): Promise<McVersionsEntity> {
    const version = this.versionsRepository.create({
      name: dto.name,
      releaseVersion: dto.releaseVersion ?? null,
      downloadLink: dto.downloadLink ?? null,
    });

    return this.versionsRepository.save(version);
  }

  async update(
    id: number,
    dto: UpdateMcVersionDto,
  ): Promise<McVersionsEntity> {
    const version = await this.findById(id);
    if (dto.name !== undefined) version.name = dto.name;
    if (dto.releaseVersion !== undefined)
      version.releaseVersion = dto.releaseVersion;
    if (dto.downloadLink !== undefined) version.downloadLink = dto.downloadLink;

    return this.versionsRepository.save(version);
  }

  async delete(id: number): Promise<{ message: string }> {
    const version = await this.versionsRepository.findOne({
      where: { id },
      relations: { mods: true, servers: true },
    });
    if (!version) {
      throw new NotFoundException('Minecraft version not found');
    }
    if (version.mods.length || version.servers.length) {
      throw new ConflictException(
        'Cannot delete a Minecraft version that is assigned to mods or servers',
      );
    }

    await this.versionsRepository.remove(version);
    return { message: 'Minecraft version deleted successfully' };
  }
}
