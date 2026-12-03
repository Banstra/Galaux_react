import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import { AdminGuard } from '../auth/guards/admin.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateMcVersionDto } from './dto/CreateMcVersion.dto';
import { McVersionResponseDto } from './dto/McVersionResponse.dto';
import { UpdateMcVersionDto } from './dto/UpdateMcVersion.dto';
import { MinecraftVersionsService } from './minecraft-versions.service';

@ApiTags('Версии Minecraft')
@Controller('mc-version')
export class MinecraftVersionsController {
  constructor(private readonly versionsService: MinecraftVersionsService) {}

  @Get()
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'array',
          items: { $ref: '#/components/schemas/McVersionResponseDto' },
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
    const result = await this.versionsService.findAll(page, limit);
    return {
      ...result,
      data: result.data.map((version) =>
        plainToInstance(McVersionResponseDto, version, {
          excludeExtraneousValues: true,
        }),
      ),
    };
  }

  @Get(':id')
  @ApiOkResponse({ type: McVersionResponseDto })
  async findById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<McVersionResponseDto> {
    const version = await this.versionsService.findById(id);
    return plainToInstance(McVersionResponseDto, version, {
      excludeExtraneousValues: true,
    });
  }

  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: CreateMcVersionDto })
  @ApiOkResponse({ type: McVersionResponseDto })
  async create(
    @Body() dto: CreateMcVersionDto,
  ): Promise<McVersionResponseDto> {
    const version = await this.versionsService.create(dto);
    return plainToInstance(McVersionResponseDto, version, {
      excludeExtraneousValues: true,
    });
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: UpdateMcVersionDto })
  @ApiOkResponse({ type: McVersionResponseDto })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMcVersionDto,
  ): Promise<McVersionResponseDto> {
    const version = await this.versionsService.update(id, dto);
    return plainToInstance(McVersionResponseDto, version, {
      excludeExtraneousValues: true,
    });
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('access-token')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.versionsService.delete(id);
  }
}
