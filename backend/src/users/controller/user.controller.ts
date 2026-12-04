import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
  Request,
  ValidationPipe,
  Param,
} from '@nestjs/common';
import { CreateUserDto } from '../dto/CreateUser.dto';
import { UserService } from '../service/user.service';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { UpdateUserDto } from '../dto/UpdateUser.dto';
import { UserResponseDto } from '../dto/UserResponse.dto';
import { plainToInstance } from 'class-transformer';
import { UserShortResponseDto } from '../dto/UserShortResponse.dto';
import type { Request as ExpressRequest } from 'express';
import { AuditRequestContext } from '../../audit/audit.service';

function getAuditRequestContext(request: ExpressRequest): AuditRequestContext {
  return {
    ipAddress: request.ip ?? null,
    userAgent: request.get('user-agent') ?? null,
  };
}

@ApiTags('Пользователи')
@Controller('user')
export class UserController {
  constructor(private userService: UserService) {}

  @Post()
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: CreateUserDto })
  @ApiOkResponse({ type: UserResponseDto })
  async createUser(
    @Request() request: ExpressRequest,
    @Body() createUserDto: CreateUserDto,
  ): Promise<UserResponseDto> {
    const user = await this.userService.createUser(
      createUserDto,
      getAuditRequestContext(request),
    );
    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  @Patch('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiBody({ type: UpdateUserDto })
  @ApiOkResponse({ type: UserResponseDto })
  async updateProfile(
    @Request() req: ExpressRequest & { user: { id: number } },
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const user = await this.userService.updateProfile(
      req.user.id,
      updateUserDto,
      {
        actorUserId: req.user.id,
        ipAddress: req.ip ?? null,
        userAgent: req.get('user-agent') ?? null,
      },
    );
    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }

  @Get()
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: { $ref: '#/components/schemas/UserResponseDto' },
        },
        total: { type: 'number' },
        page: { type: 'number' },
        limit: { type: 'number' },
      },
    },
  })
  async findAll(@Query('page') page = 1, @Query('limit') limit = 20) {
    const result = await this.userService.findAll(Number(page), Number(limit));

    return {
      ...result,
      data: result.data.map((user) =>
        plainToInstance(UserResponseDto, user, {
          excludeExtraneousValues: true,
        }),
      ),
    };
  }

  @Get('search')
  @ApiQuery({
    name: 'q',
    required: true,
    description: 'Поисковый запрос по нику',
    example: 'test',
  })
  @ApiOkResponse({ type: [UserShortResponseDto] })
  async search(@Query('q') query: string): Promise<UserShortResponseDto[]> {
    const users = await this.userService.searchByUsername(query);

    return users.map((user) =>
      plainToInstance(UserShortResponseDto, user, {
        excludeExtraneousValues: true,
      }),
    );
  }

  @Get(':id')
  @ApiOkResponse({ type: UserResponseDto })
  async findById(@Param('id') id: number): Promise<UserResponseDto> {
    const user = await this.userService.findById(id);
    return plainToInstance(UserResponseDto, user, {
      excludeExtraneousValues: true,
    });
  }
}
