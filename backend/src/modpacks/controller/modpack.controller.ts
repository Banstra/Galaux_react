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
  Request,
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
import { ModpacksEntity } from '../../typeorm/entities/Modpacks.entity';
import { CreateModpackDto } from '../dto/CreateModpack.dto';
import { ModpackResponseDto } from '../dto/ModpackResponse.dto';
import { ModpackSummaryResponseDto } from '../dto/ModpackSummaryResponse.dto';
import { UpdateModpackDto } from '../dto/UpdateModpack.dto';
import { ModpackService } from '../service/modpack.service';

@ApiTags('Сборки модов')
@Controller('modpack')
export class ModpackController {
  constructor(private readonly modpackService: ModpackService) {}

  private toResponseDto(modpack: ModpacksEntity): ModpackResponseDto {
    return plainToInstance(
      ModpackResponseDto,
      {
        id: modpack.id,
        name: modpack.name,
        description: modpack.description,
        iconUrl: modpack.iconUrl,
        mcVersion: modpack.mcVersion,
        version: modpack.version,
        mods: (modpack.modpackMods ?? []).map((entry) => ({
          id: entry.mod.id,
          name: entry.mod.name,
          slug: entry.mod.slug,
          description: entry.mod.description,
          iconUrl: entry.mod.iconUrl,
          version: entry.modVersion,
        })),
      },
      { excludeExtraneousValues: true },
    );
  }

  private toSummaryResponseDto(
    modpack: ModpacksEntity,
  ): ModpackSummaryResponseDto {
    return plainToInstance(
      ModpackSummaryResponseDto,
      {
        id: modpack.id,
        name: modpack.name,
        description: modpack.description,
        iconUrl: modpack.iconUrl,
        mcVersion: modpack.mcVersion,
        version: modpack.version,
        modsCount: modpack.modpackMods?.length ?? 0,
      },
      { excludeExtraneousValues: true },
    );
  }

  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: CreateModpackDto })
  @ApiOkResponse({ type: ModpackResponseDto })
  async create(
    @Request() req: any,
    @Body() dto: CreateModpackDto,
  ): Promise<ModpackResponseDto> {
    const modpack = await this.modpackService.create(req.user.id, dto);
    return this.toResponseDto(modpack);
  }

  @Get()
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  async findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    const result = await this.modpackService.findAll(page, limit);
    return {
      ...result,
      data: result.data.map((modpack) => this.toSummaryResponseDto(modpack)),
    };
  }

  @Get(':id')
  @ApiOkResponse({ type: ModpackResponseDto })
  async findById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ModpackResponseDto> {
    return this.toResponseDto(await this.modpackService.findById(id));
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('access-token')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: UpdateModpackDto })
  @ApiOkResponse({ type: ModpackResponseDto })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateModpackDto,
  ): Promise<ModpackResponseDto> {
    return this.toResponseDto(await this.modpackService.update(id, dto));
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiBearerAuth('access-token')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.modpackService.delete(id);
  }
}
