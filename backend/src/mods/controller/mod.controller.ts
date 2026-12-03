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
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../../auth/guards/admin.guard';
import { ModsEntity } from '../../typeorm/entities/Mods.entity';
import { CreateModDto } from '../dto/CreateMod.dto';
import { ModResponseDto } from '../dto/ModResponse.dto';
import { UpdateModDto } from '../dto/UpdateMod.dto';
import { ModService } from '../service/mod.service';

@ApiTags('Моды')
@Controller('mod')
export class ModController {
  constructor(private readonly modService: ModService) {}

  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: CreateModDto })
  @ApiOkResponse({ type: ModResponseDto })
  async create(@Body() dto: CreateModDto): Promise<ModResponseDto> {
    const mod = await this.modService.create(dto);
    return this.toResponseDto(mod);
  }

  @Get()
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'search', required: false, example: 'create' })
  async findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('search') search?: string,
  ) {
    const result = await this.modService.findAll(page, limit, search);
    return {
      ...result,
      data: result.data.map((mod) => this.toResponseDto(mod)),
    };
  }

  @Get(':id')
  @ApiOkResponse({ type: ModResponseDto })
  async findById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ModResponseDto> {
    return this.toResponseDto(await this.modService.findById(id));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: UpdateModDto })
  @ApiOkResponse({ type: ModResponseDto })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateModDto,
  ): Promise<ModResponseDto> {
    return this.toResponseDto(await this.modService.update(id, dto));
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('access-token')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.modService.delete(id);
  }

  private toResponseDto(mod: ModsEntity): ModResponseDto {
    return plainToInstance(
      ModResponseDto,
      {
        id: mod.id,
        name: mod.name,
        slug: mod.slug,
        description: mod.description,
        iconUrl: mod.iconUrl,
        modrinthId: mod.modrinthId,
        curseforgeId: mod.curseforgeId,
        mcVersionIds: mod.mcVersions.map(({ id }) => id),
      },
      { excludeExtraneousValues: true },
    );
  }
}
