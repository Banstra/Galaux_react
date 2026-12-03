import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { ModpacksEntity } from '../../typeorm/entities/Modpacks.entity';
import { ModpackModsEntity } from '../../typeorm/entities/ModpackMods.entity';
import { ModsEntity } from '../../typeorm/entities/Mods.entity';
import { ServersEntity } from '../../typeorm/entities/Servers.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { CreateModpackDto } from '../dto/CreateModpack.dto';
import { UpdateModpackDto } from '../dto/UpdateModpack.dto';

@Injectable()
export class ModpackService {
  constructor(
    @InjectRepository(ModpacksEntity)
    private modpackRepository: Repository<ModpacksEntity>,
    @InjectRepository(ModpackModsEntity)
    private modpackModRepository: Repository<ModpackModsEntity>,
    @InjectRepository(ModsEntity)
    private modRepository: Repository<ModsEntity>,
    @InjectRepository(UsersEntity)
    private userRepository: Repository<UsersEntity>,
    @InjectRepository(ServersEntity)
    private serverRepository: Repository<ServersEntity>,
    @InjectDataSource()
    private dataSource: DataSource,
  ) {}

  async create(
    creatorId: number,
    dto: CreateModpackDto,
  ): Promise<ModpacksEntity> {
    const creator = await this.userRepository.findOne({
      where: { id: creatorId },
    });
    if (!creator) {
      throw new NotFoundException('Creator not found');
    }
    await this.ensureModsExist(dto.mods);

    const id = await this.dataSource.transaction(async (manager) => {
      const modpackRepository = manager.getRepository(ModpacksEntity);
      const modpackModRepository = manager.getRepository(ModpackModsEntity);
      const modpack = await modpackRepository.save(
        modpackRepository.create({
          name: dto.name,
          description: dto.description ?? null,
          iconUrl: dto.iconUrl ?? null,
          mcVersion: dto.mcVersion,
          version: dto.version,
          creator,
        }),
      );

      if (dto.mods?.length) {
        await modpackModRepository.save(
          dto.mods.map((modId) =>
            modpackModRepository.create({
              modpackId: modpack.id,
              modId,
              modVersion: dto.version,
              isRequired: true,
              configFileUrl: null,
            }),
          ),
        );
      }

      return modpack.id;
    });

    return this.findById(id);
  }

  async findAll(page = 1, limit = 20) {
    const [modpacks, total] = await this.modpackRepository.findAndCount({
      relations: { modpackMods: { mod: true } },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });
    return { data: modpacks, total, page, limit };
  }

  async findById(id: number): Promise<ModpacksEntity> {
    const modpack = await this.modpackRepository.findOne({
      where: { id },
      relations: { modpackMods: { mod: true } },
    });
    if (!modpack) {
      throw new NotFoundException('Modpack not found');
    }
    return modpack;
  }

  async update(id: number, dto: UpdateModpackDto): Promise<ModpacksEntity> {
    await this.findById(id);
    await this.ensureModsExist(dto.mods);

    await this.dataSource.transaction(async (manager) => {
      const modpackRepository = manager.getRepository(ModpacksEntity);
      const modpackModRepository = manager.getRepository(ModpackModsEntity);
      const modpack = await modpackRepository.findOne({ where: { id } });
      if (!modpack) {
        throw new NotFoundException('Modpack not found');
      }

      if (dto.name !== undefined) modpack.name = dto.name;
      if (dto.description !== undefined) modpack.description = dto.description;
      if (dto.iconUrl !== undefined) modpack.iconUrl = dto.iconUrl;
      if (dto.mcVersion !== undefined) modpack.mcVersion = dto.mcVersion;
      if (dto.version !== undefined) modpack.version = dto.version;
      await modpackRepository.save(modpack);

      if (dto.mods !== undefined) {
        await modpackModRepository.delete({ modpackId: id });
        if (dto.mods.length) {
          await modpackModRepository.save(
            dto.mods.map((modId) =>
              modpackModRepository.create({
                modpackId: id,
                modId,
                modVersion: modpack.version,
                isRequired: true,
                configFileUrl: null,
              }),
            ),
          );
        }
      }
    });

    return this.findById(id);
  }

  async delete(id: number): Promise<{ message: string }> {
    const modpack = await this.findById(id);
    const serversUsingModpack = await this.serverRepository.count({
      where: { modpack: { id } },
    });
    if (serversUsingModpack > 0) {
      throw new BadRequestException(
        'Cannot delete a modpack that is assigned to a server',
      );
    }

    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(ModpackModsEntity).delete({ modpackId: id });
      await manager.getRepository(ModpacksEntity).remove(modpack);
    });
    return { message: 'Modpack deleted successfully' };
  }

  private async ensureModsExist(mods: CreateModpackDto['mods']): Promise<void> {
    if (!mods?.length) return;

    if (new Set(mods).size !== mods.length) {
      throw new BadRequestException('A mod can only be added once per modpack');
    }

    const existingMods = await this.modRepository.findBy({ id: In(mods) });
    if (existingMods.length !== mods.length) {
      throw new NotFoundException('One or more mods not found');
    }
  }
}
