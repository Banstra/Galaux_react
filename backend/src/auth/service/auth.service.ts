import { BadRequestException, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../../users/service/user.service';
import * as argon2 from 'argon2';
import { plainToInstance } from 'class-transformer';
import { UserResponseDto } from '../../users/dto/UserResponse.dto';
import { IUser } from '../../utils/types';
import { AuditRequestContext, AuditService } from '../../audit/audit.service';
import { UserAction } from '@galaux/core-types';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UserService,
    private jwtService: JwtService,
    private auditService: AuditService,
  ) {}

  async getProfile(userId: number): Promise<UserResponseDto> {
    const user = await this.usersService.findById(userId);
    return plainToInstance(UserResponseDto, user);
  }

  async validateUser(
    username: string,
    password: string,
    context: AuditRequestContext = {},
  ): Promise<any> {
    const user = await this.usersService.findByUsername(username);

    if (!user) {
      await this.auditService.record({
        userId: null,
        action: UserAction.LOGIN,
        details: {
          outcome: 'failure',
          reason: 'invalid_credentials',
          username: username.slice(0, 100),
        },
        ...context,
      });
      throw new BadRequestException('User not found');
    }

    const passwordMatch = await argon2.verify(user.passwordHash, password);
    if (!passwordMatch) {
      await this.auditService.record({
        userId: user.id,
        action: UserAction.LOGIN,
        details: { outcome: 'failure', reason: 'invalid_credentials' },
        ...context,
      });
      throw new BadRequestException('Password is incorrect');
    }

    return {
      id: user.id,
      username: user.username,
      roles: user.userRoles.map((userRole) => userRole.role),
    };
  }

  async login(user: IUser, context: AuditRequestContext = {}) {
    const payload = {
      id: user.id,
      username: user.username,
      roles: user.roles,
    };

    const accessToken = this.jwtService.sign(payload);
    await this.auditService.record({
      userId: user.id,
      action: UserAction.LOGIN,
      details: { outcome: 'success' },
      ...context,
    });

    return {
      id: user.id,
      username: user.username,
      access_token: accessToken,
    };
  }

  async logout(
    userId: number,
    context: AuditRequestContext = {},
  ): Promise<void> {
    await this.auditService.record({
      userId,
      action: UserAction.LOGOUT,
      ...context,
    });
  }
}
