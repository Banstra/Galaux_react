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

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(UsersEntity)
    private userRepository: Repository<UsersEntity>,
    @InjectRepository(UserCustomsEntity)
    private userCustomsRepository: Repository<UserCustomsEntity>,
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
  ): Promise<UsersEntity> {
    const user = await this.userRepository.findOne({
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
    const hasCustomFields =
      updateUserDto.avatarUrl !== undefined ||
      updateUserDto.skinUrl !== undefined ||
      updateUserDto.bio !== undefined ||
      updateUserDto.activeBannerId !== undefined;

    if (hasCustomFields) {
      if (!user.userCustoms) {
        user.userCustoms = this.userCustomsRepository.create({ userId });
      }
      if (updateUserDto.avatarUrl !== undefined)
        user.userCustoms.avatarUrl = updateUserDto.avatarUrl;
      if (updateUserDto.skinUrl !== undefined)
        user.userCustoms.skinUrl = updateUserDto.skinUrl;
      if (updateUserDto.bio !== undefined)
        user.userCustoms.bio = updateUserDto.bio;
      if (updateUserDto.activeBannerId !== undefined)
        user.userCustoms.activeBanner.id = updateUserDto.activeBannerId;
      await this.userCustomsRepository.save(user.userCustoms);
    }
    return this.userRepository.save(user);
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
