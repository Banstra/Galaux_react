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
} from '@nestjs/common';
import { ServerService } from '../service/server.service';
import { AssignServerModpackDto } from '../dto/AssignServerModpack.dto';
import { CreateServerDto } from '../dto/CreateServer.dto';
import { UpdateServerDto } from '../dto/UpdateServer.dto';
import { ServerResponseDto } from '../dto/ServerResponse.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../../auth/guards/admin.guard';
import { ServerManagementGuard } from '../guards/server-management.guard';
import { toServerResponseDto } from '../dto/server-response.mapper';

@ApiTags('Серверы')
@Controller('server')
export class ServerController {
  constructor(private readonly serverService: ServerService) {}

  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: CreateServerDto })
  @ApiOkResponse({ type: ServerResponseDto })
  async create(
    @Body() createServerDto: CreateServerDto,
  ): Promise<ServerResponseDto> {
    const server = await this.serverService.createServer(createServerDto);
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

  @Patch(':id')
  @UseGuards(JwtAuthGuard, ServerManagementGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: UpdateServerDto })
  @ApiOkResponse({ type: ServerResponseDto })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateServerDto: UpdateServerDto,
  ): Promise<ServerResponseDto> {
    const server = await this.serverService.updateServer(id, updateServerDto);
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

  @Delete(':id')
  @UseGuards(JwtAuthGuard, ServerManagementGuard)
  @ApiBearerAuth('access-token')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.serverService.deleteServer(id);
  }
}
