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
import { UpdateUserDto } from '../dto/UpdateUse.dto';
import { UserRole } from '@galaux/core-types';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(UsersEntity)
    private userRepository: Repository<UsersEntity>,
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
      role: UserRole.PLAYER,
      balance: '0',
      isOnline: false,
    });

    return this.userRepository.save(newUser);
  }

  async findByUsername(username: string): Promise<UsersEntity | null> {
    return this.userRepository.findOne({ where: { username } });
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
  //       role: UserRole.PLAYER,
  //       // passwordHash: '',
  //     });
  //     await this.userRepository.save(user);
  //   }
  //   return user;
  // }

  async updateProfile(
    userId: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UsersEntity> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    if (updateUserDto.displayName !== undefined)
      user.displayName = updateUserDto.displayName;
    if (updateUserDto.profileInfo !== undefined)
      user.profileInfo = updateUserDto.profileInfo;
    if (updateUserDto.telegramLink !== undefined)
      user.telegramLink = updateUserDto.telegramLink;
    if (updateUserDto.discordLink !== undefined)
      user.discordLink = updateUserDto.discordLink;

    return this.userRepository.save(user);
  }

  async findAll(page = 1, limit = 20) {
    const [users, total] = await this.userRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return { data: users, total, page, limit };
  }

  async findById(id: string): Promise<UsersEntity> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Пользователь не найден');

    return user;
  }

  async searchByUsername(query: string): Promise<UsersEntity[]> {
    if (!query || query.trim().length === 0 || query.length > 50) {
      return [];
    }

    return this.userRepository.find({
      where: { username: ILike(`%${query}%`) },
      take: 10,
    });
  }
}
