import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { ILike, Repository } from 'typeorm';
import { CreateUserDto } from '../dto/CreateUser.dto';
import * as argon2 from 'argon2';
import { UpdateUserDto } from '../dto/UpdateUser.dto';
import { UserAction, UserRole } from '@galaux/core-types';
import { UserCustomsEntity } from '../../typeorm/entities/UserCustoms.entity';
import { AuditRequestContext, AuditService } from '../../audit/audit.service';
import { CosmeticBannersEntity } from '../../typeorm/entities/CosmeticBanners.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(UsersEntity)
    private userRepository: Repository<UsersEntity>,
    private auditService: AuditService,
  ) {}

  async createUser(
    createUserDto: CreateUserDto,
    context: AuditRequestContext = {},
  ): Promise<UsersEntity> {
    const existUser = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });
    if (existUser) throw new BadRequestException('This email is already taken');

    const passwordHash = await argon2.hash(createUserDto.password);
    const userId = await this.userRepository.manager.transaction(
      async (manager) => {
        const usersRepository = manager.getRepository(UsersEntity);
        const newUser = usersRepository.create({
          email: createUserDto.email,
          passwordHash,
          username: createUserDto.username,
          userRoles: [{ role: UserRole.PLAYER }],
          balance: '0',
          isOnline: false,
        });

        const savedUser = await usersRepository.save(newUser);
        await this.auditService.record(
          {
            userId: savedUser.id,
            action: UserAction.REGISTER,
            details: { outcome: 'success' },
            ...context,
          },
          manager,
        );
        return savedUser.id;
      },
    );

    return this.findById(userId);
  }

  async findByUsername(username: string): Promise<UsersEntity | null> {
    return this.userRepository.findOne({
      where: { username },
      relations: { userRoles: true },
    });
  }

  // пригодится для авторизации через сторонние сервисы потом
  // async findOrCreate(profile: any): Promise<UsersEntity> {
  //   let user = await this.userRepository.findOne({
  //     where: { email: profile.email },
  //   });
  //
  //   if (!user) {
  //     user = this.userRepository.create({
  //       email: profile.email,
  //       username: profile.displayName || profile.email.split('@')[0],
  //       isOnline: false,
  //       balance: '0',
  //       // passwordHash: '',
  //     });
  //     await this.userRepository.save(user);
  //   }
  //   return user;
  // }

  async updateProfile(
    userId: number,
    updateUserDto: UpdateUserDto,
    context: AuditRequestContext = {},
  ): Promise<UsersEntity> {
    const changedFields = (
      [
        'displayName',
        'profileInfo',
        'avatarUrl',
        'skinUrl',
        'bio',
        'activeBannerId',
        'telegramLink',
        'discordLink',
      ] as const
    ).filter((field) => updateUserDto[field] !== undefined);

    return this.userRepository.manager.transaction(async (manager) => {
      const usersRepository = manager.getRepository(UsersEntity);
      const user = await usersRepository.findOne({
        where: { id: userId },
        relations: { userCustoms: true, userRoles: true },
      });

      if (!user) throw new NotFoundException('User not found');
      if (updateUserDto.displayName !== undefined)
        user.displayName = updateUserDto.displayName;
      if (updateUserDto.profileInfo !== undefined)
        user.profileInfo = updateUserDto.profileInfo;
      if (updateUserDto.telegramLink !== undefined)
        user.telegramLink = updateUserDto.telegramLink;
      if (updateUserDto.discordLink !== undefined)
        user.discordLink = updateUserDto.discordLink;

      const hasCustomFields = changedFields.some((field) =>
        ['avatarUrl', 'skinUrl', 'bio', 'activeBannerId'].includes(field),
      );
      if (hasCustomFields) {
        const customsRepository = manager.getRepository(UserCustomsEntity);
        const customs =
          user.userCustoms ?? customsRepository.create({ userId });

        if (updateUserDto.avatarUrl !== undefined)
          customs.avatarUrl = updateUserDto.avatarUrl;
        if (updateUserDto.skinUrl !== undefined)
          customs.skinUrl = updateUserDto.skinUrl;
        if (updateUserDto.bio !== undefined) customs.bio = updateUserDto.bio;
        if (updateUserDto.activeBannerId !== undefined) {
          const banner = await manager
            .getRepository(CosmeticBannersEntity)
            .findOne({ where: { id: updateUserDto.activeBannerId } });
          if (!banner) throw new NotFoundException('Banner not found');
          customs.activeBanner = banner;
        }

        user.userCustoms = await customsRepository.save(customs);
      }

      const updatedUser = await usersRepository.save(user);
      if (changedFields.length > 0) {
        await this.auditService.record(
          {
            userId,
            action: UserAction.PROFILE_UPDATE,
            details: { changedFields },
            ...context,
          },
          manager,
        );
      }
      return updatedUser;
    });
  }

  async findAll(page = 1, limit = 20) {
    const [users, total] = await this.userRepository.findAndCount({
      relations: {
        userCustoms: true,
        userRoles: true,
      },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { data: users, total, page, limit };
  }

  async findById(id: number) {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: {
        userCustoms: true,
        userBadges: true,
        userRoles: true,
      },
    });

    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async searchByUsername(query: string): Promise<UsersEntity[]> {
    return this.userRepository.find({
      where: { username: ILike(`%${query}%`) },
      relations: { userCustoms: true },
      select: {
        id: true,
        username: true,
        userCustoms: {
          avatarUrl: true,
        },
      },
      take: 20,
    });
  }
}
