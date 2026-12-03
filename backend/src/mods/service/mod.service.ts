import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ModsEntity } from '../../typeorm/entities/Mods.entity';
import { McVersionsEntity } from '../../typeorm/entities/McVersions.entity';
import { ModpackModsEntity } from '../../typeorm/entities/ModpackMods.entity';
import { CreateModDto } from '../dto/CreateMod.dto';
import { UpdateModDto } from '../dto/UpdateMod.dto';

@Injectable()
export class ModService {
  constructor(
    @InjectRepository(ModsEntity)
    private modRepository: Repository<ModsEntity>,
    @InjectRepository(McVersionsEntity)
    private mcVersionRepository: Repository<McVersionsEntity>,
    @InjectRepository(ModpackModsEntity)
    private modpackModRepository: Repository<ModpackModsEntity>,
  ) {}

  async create(dto: CreateModDto): Promise<ModsEntity> {
    await this.ensureSlugAvailable(dto.slug);
    const mcVersions =
      dto.mcVersionIds === undefined
        ? []
        : await this.findMcVersions(dto.mcVersionIds);
    const mod = this.modRepository.create({
      name: dto.name,
      slug: dto.slug ?? null,
      description: dto.description ?? null,
      iconUrl: dto.iconUrl ?? null,
      modrinthId: dto.modrinthId ?? null,
      curseforgeId: dto.curseforgeId ?? null,
      mcVersions,
    });

    const savedMod = await this.modRepository.save(mod);
    return this.findById(savedMod.id);
  }

  async findAll(page = 1, limit = 20, search?: string) {
    const query = this.modRepository
      .createQueryBuilder('mod')
      .leftJoinAndSelect('mod.mcVersions', 'mcVersion')
      .skip((page - 1) * limit)
      .take(limit)
      .orderBy('mod.createdAt', 'DESC');

    const searchTerm = search?.trim();
    if (searchTerm) {
      query.andWhere('(mod.name ILIKE :search OR mod.slug ILIKE :search)', {
        search: `%${searchTerm}%`,
      });
    }

    const [mods, total] = await query.getManyAndCount();
    return { data: mods, total, page, limit };
  }

  async findById(id: number): Promise<ModsEntity> {
    const mod = await this.modRepository.findOne({
      where: { id },
      relations: { mcVersions: true },
    });
    if (!mod) {
      throw new NotFoundException('Mod not found');
    }
    return mod;
  }

  async update(id: number, dto: UpdateModDto): Promise<ModsEntity> {
    const mod = await this.findById(id);
    if (dto.slug !== undefined && dto.slug !== mod.slug) {
      await this.ensureSlugAvailable(dto.slug);
    }

    if (dto.name !== undefined) mod.name = dto.name;
    if (dto.slug !== undefined) mod.slug = dto.slug;
    if (dto.description !== undefined) mod.description = dto.description;
    if (dto.iconUrl !== undefined) mod.iconUrl = dto.iconUrl;
    if (dto.modrinthId !== undefined) mod.modrinthId = dto.modrinthId;
    if (dto.curseforgeId !== undefined) mod.curseforgeId = dto.curseforgeId;
    if (dto.mcVersionIds !== undefined) {
      mod.mcVersions = await this.findMcVersions(dto.mcVersionIds);
    }

    await this.modRepository.save(mod);
    return this.findById(id);
  }

  async delete(id: number): Promise<{ message: string }> {
    const mod = await this.findById(id);
    await this.modpackModRepository.delete({ modId: id });
    mod.mcVersions = [];
    await this.modRepository.save(mod);
    await this.modRepository.remove(mod);
    return { message: 'Mod deleted successfully' };
  }

  private async ensureSlugAvailable(slug?: string | null): Promise<void> {
    if (slug === undefined || slug === null) return;

    const existingMod = await this.modRepository.findOne({ where: { slug } });
    if (existingMod) {
      throw new BadRequestException('Mod with this slug already exists');
    }
  }

  private async findMcVersions(ids: number[]): Promise<McVersionsEntity[]> {
    const versions = await this.mcVersionRepository.findBy({ id: In(ids) });
    if (versions.length !== ids.length) {
      throw new NotFoundException('One or more Minecraft versions not found');
    }
    return versions;
  }
}
