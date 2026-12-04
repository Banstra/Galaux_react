import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request as ExpressRequest } from 'express';
import { AuthService } from '../service/auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({ passReqToCallback: true });
  }

  async validate(
    request: ExpressRequest,
    username: string,
    password: string,
  ): Promise<any> {
    const user = await this.authService.validateUser(username, password, {
      ipAddress: request.ip ?? null,
      userAgent: request.get('user-agent') ?? null,
    });
    if (!user) {
      throw new UnauthorizedException();
    }
    return user;
  }
}
