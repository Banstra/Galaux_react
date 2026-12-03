import {
  BadRequestException,
  Injectable
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../../users/service/user.service';
import * as argon2 from 'argon2';
import { plainToInstance } from 'class-transformer';
import { UserResponseDto } from '../../users/dto/UserResponse.dto';
import { IUser } from '../../utils/types';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UserService,
    private jwtService: JwtService,
  ) {}

  async getProfile(userId: number): Promise<UserResponseDto> {
    const user = await this.usersService.findById(userId);
    return plainToInstance(UserResponseDto, user);
  }

  async validateUser(username: string, password: string): Promise<any> {
    const user = await this.usersService.findByUsername(username);

    if (!user) {
      throw new BadRequestException('User not found');
    }

    const passwordMatch = await argon2.verify(user.passwordHash, password);
    if (!passwordMatch) {
      throw new BadRequestException('Password is incorrect');
    }

    return {
      id: user.id,
      username: user.username,
      roles: user.userRoles.map((userRole) => userRole.role),
    };
  }

  async login(user: IUser) {
    const payload = {
      id: user.id,
      username: user.username,
      roles: user.roles,
    };

    return {
      id: user.id,
      username: user.username,
      access_token: this.jwtService.sign(payload),
    };
  }
}
