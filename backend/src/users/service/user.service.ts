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
import { UserRole } from '@galaux/core-types';
import { UserCustomsEntity } from '../../typeorm/entities/UserCustoms.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(UsersEntity)
    private userRepository: Repository<UsersEntity>,
    @InjectRepository(UserCustomsEntity)
    private userCustomsRepository: Repository<UserCustomsEntity>,
  ) {}

  async createUser(createUserDto: CreateUserDto): Promise<UsersEntity> {
    const existUser = await this.userRepository.findOne({
      where: { email: createUserDto.email },
    });
    if (existUser) throw new BadRequestException('This email is already taken');

    const newUser = this.userRepository.create({
      email: createUserDto.email,
      passwordHash: await argon2.hash(createUserDto.password),
      username: createUserDto.username,
      userRoles: [{ role: UserRole.PLAYER }],
      balance: '0',
      isOnline: false,
    });

    const savedUser = await this.userRepository.save(newUser);
    return this.findById(savedUser.id);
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
