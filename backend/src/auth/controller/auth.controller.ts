import {
  Controller,
  Get,
  Request,
  UseGuards,
  Res,
  Post,
  Req,
} from '@nestjs/common';
import type { Request as ExpressRequest } from 'express';
import { AuthService } from '../service/auth.service';
import { LocalAuthGuard } from '../guards/local-auth.guard';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { MicrosoftAuthGuard } from '../guards/microsoft.guard';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { LoginResponseDto } from '../dto/LoginResponse.dto';
import { UserResponseDto } from '../../users/dto/UserResponse.dto';
import { AuditRequestContext } from '../../audit/audit.service';
import { IUser } from '../../utils/types';

function getAuditRequestContext(request: ExpressRequest): AuditRequestContext {
  return {
    ipAddress: request.ip ?? null,
    userAgent: request.get('user-agent') ?? null,
  };
}

@ApiTags('Авторизация')
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @UseGuards(LocalAuthGuard)
  @Post('login')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        username: { type: 'string', example: 'testUser123' },
        password: { type: 'string', example: 'mySecretPassword123' },
      },
    },
  })
  @ApiOkResponse({ type: LoginResponseDto })
  async login(@Request() req: ExpressRequest & { user: IUser }) {
    return this.authService.login(req.user, getAuditRequestContext(req));
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @Post('logout')
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Logged out successfully' },
      },
    },
  })
  async logout(@Request() req: ExpressRequest & { user: { id: number } }) {
    await this.authService.logout(req.user.id, getAuditRequestContext(req));
    return { message: 'Logged out successfully' };
  }

  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @Get('profile')
  @ApiOkResponse({ type: UserResponseDto })
  getProfile(@Request() req: any) {
    return this.authService.getProfile(req.user.id);
  }

  @Get('microsoft')
  @UseGuards(MicrosoftAuthGuard)
  async microsoftAuth() {}

  @Get('microsoft/callback')
  @UseGuards(MicrosoftAuthGuard)
  async microsoftAuthRedirect(@Req() req: any, @Res() res: any) {
    const user = req.user;

    const payload = {
      id: user.id,
      username: user.username,
      roles: user.roles ?? [],
    };
    const access_token = this.authService['jwtService'].sign(payload);

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    return res.redirect(`${frontendUrl}/auth/callback?token=${access_token}`);
  }
}
