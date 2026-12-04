import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
  ParseIntPipe,
  DefaultValuePipe,
  Request,
} from '@nestjs/common';
import type { Request as ExpressRequest } from 'express';
import { ServerService } from '../service/server.service';
import { AssignServerModpackDto } from '../dto/AssignServerModpack.dto';
import { CreateServerMemberDto } from '../dto/CreateServerMember.dto';
import { CreateServerShopDto } from '../dto/CreateServerShop.dto';
import { CreateServerDto } from '../dto/CreateServer.dto';
import { UpdateServerDto } from '../dto/UpdateServer.dto';
import { UpdateServerShopDto } from '../dto/UpdateServerShop.dto';
import { ServerResponseDto } from '../dto/ServerResponse.dto';
import { ServerShopDetailsResponseDto } from '../dto/ServerShopDetailsResponse.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { ServerAdminGuard } from '../guards/server-admin.guard';
import { ServerManagementGuard } from '../guards/server-management.guard';
import { toServerResponseDto } from '../dto/server-response.mapper';

type AuthenticatedRequest = ExpressRequest & {
  user: { id: number };
};

@ApiTags('Серверы')
@Controller('server')
export class ServerController {
  constructor(private readonly serverService: ServerService) {}

  @Post()
  @UseGuards(JwtAuthGuard, ServerAdminGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: CreateServerDto })
  @ApiOkResponse({ type: ServerResponseDto })
  async create(
    @Request() req: AuthenticatedRequest,
    @Body() createServerDto: CreateServerDto,
  ): Promise<ServerResponseDto> {
    const server = await this.serverService.createServer(createServerDto, {
      actorUserId: req.user.id,
      ipAddress: req.ip ?? null,
      userAgent: req.get('user-agent') ?? null,
    });
    return toServerResponseDto(server);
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
          items: { $ref: '#/components/schemas/ServerResponseDto' },
        },
        total: { type: 'number' },
        page: { type: 'number' },
        limit: { type: 'number' },
      },
    },
  })
  async findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    const result = await this.serverService.findAll(page, limit);
    return {
      ...result,
      data: result.data.map((server) => toServerResponseDto(server)),
    };
  }

  @Get(':id')
  @ApiOkResponse({ type: ServerResponseDto })
  async findById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ServerResponseDto> {
    const server = await this.serverService.findById(id);
    return toServerResponseDto(server);
  }

  @Get(':id/shop')
  @ApiOkResponse({ type: ServerShopDetailsResponseDto })
  async getShopDetails(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ServerShopDetailsResponseDto> {
    return this.serverService.getShopDetails(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, ServerManagementGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: UpdateServerDto })
  @ApiOkResponse({ type: ServerResponseDto })
  async update(
    @Request() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
    @Body() updateServerDto: UpdateServerDto,
  ): Promise<ServerResponseDto> {
    const server = await this.serverService.updateServer(id, updateServerDto, {
      actorUserId: req.user.id,
      ipAddress: req.ip ?? null,
      userAgent: req.get('user-agent') ?? null,
    });
    return toServerResponseDto(server);
  }

  @Patch(':id/modpack')
  @UseGuards(JwtAuthGuard, ServerManagementGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: AssignServerModpackDto })
  @ApiOkResponse({ type: ServerResponseDto })
  async assignModpack(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignServerModpackDto,
  ): Promise<ServerResponseDto> {
    const server = await this.serverService.assignModpack(id, dto);
    return toServerResponseDto(server);
  }

  @Post(':id/members')
  @UseGuards(JwtAuthGuard, ServerManagementGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: CreateServerMemberDto })
  @ApiOkResponse({ type: ServerResponseDto })
  async addMember(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateServerMemberDto,
  ): Promise<ServerResponseDto> {
    const server = await this.serverService.addMember(id, dto);
    return toServerResponseDto(server);
  }

  @Delete(':id/members/:userId')
  @UseGuards(JwtAuthGuard, ServerManagementGuard)
  @ApiBearerAuth('access-token')
  @ApiOkResponse({ type: ServerResponseDto })
  async removeMember(
    @Param('id', ParseIntPipe) id: number,
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<ServerResponseDto> {
    const server = await this.serverService.removeMember(id, userId);
    return toServerResponseDto(server);
  }

  @Post(':id/shop')
  @UseGuards(JwtAuthGuard, ServerManagementGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: CreateServerShopDto })
  @ApiOkResponse({ type: ServerResponseDto })
  async addShop(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateServerShopDto,
  ): Promise<ServerResponseDto> {
    const server = await this.serverService.addShop(id, dto);
    return toServerResponseDto(server);
  }

  @Patch(':id/shop')
  @UseGuards(JwtAuthGuard, ServerManagementGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: UpdateServerShopDto })
  @ApiOkResponse({ type: ServerResponseDto })
  async updateShop(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateServerShopDto,
  ): Promise<ServerResponseDto> {
    const server = await this.serverService.updateShop(id, dto);
    return toServerResponseDto(server);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, ServerManagementGuard)
  @ApiBearerAuth('access-token')
  delete(
    @Request() req: AuthenticatedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.serverService.deleteServer(id, {
      actorUserId: req.user.id,
      ipAddress: req.ip ?? null,
      userAgent: req.get('user-agent') ?? null,
    });
  }
}
