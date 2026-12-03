import {
  BadRequestException,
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
import { CommentStatus } from '@galaux/core-types';
import { plainToInstance } from 'class-transformer';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../../auth/guards/admin.guard';
import { UpdateUserDto } from '../../users/dto/UpdateUser.dto';
import { UserResponseDto } from '../../users/dto/UserResponse.dto';
import { UserService } from '../../users/service/user.service';
import { AdminCommentResponseDto } from '../dto/AdminCommentResponse.dto';
import { CreateAdminBanDto } from '../dto/CreateAdminBan.dto';
import { UpdateAdminUserRolesDto } from '../dto/UpdateAdminUserRoles.dto';
import { UpdateAdminBanDto } from '../dto/UpdateAdminBan.dto';
import { UpdateCommentStatusDto } from '../dto/UpdateCommentStatus.dto';
import { AdminService } from '../service/admin.service';

@ApiTags('Администрирование')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly userService: UserService,
  ) {}

  @Get('dashboard')
  getDashboard() {
    return this.adminService.getDashboard();
  }

  @Patch('users/:id')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: UpdateUserDto })
  @ApiOkResponse({ type: UserResponseDto })
  async updateUserProfile(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    return this.toUserResponse(await this.userService.updateProfile(id, dto));
  }

  @Patch('users/:id/roles')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: UpdateAdminUserRolesDto })
  @ApiOkResponse({ type: UserResponseDto })
  async updateUserRoles(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAdminUserRolesDto,
  ): Promise<UserResponseDto> {
    return this.toUserResponse(
      await this.adminService.updateUserRoles(id, dto.roles),
    );
  }

  @Delete('users/:id')
  deleteUser(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.adminService.deleteUser(id, req.user.id);
  }

  @Get('comments')
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'status', required: false, enum: CommentStatus })
  async findComments(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('status') status?: CommentStatus,
  ) {
    if (status && !Object.values(CommentStatus).includes(status)) {
      throw new BadRequestException('Invalid comment status');
    }

    const result = await this.adminService.findComments(page, limit, status);
    return {
      ...result,
      data: result.data.map((comment) =>
        plainToInstance(
          AdminCommentResponseDto,
          {
            id: comment.id,
            content: comment.content,
            status: comment.status,
            author: comment.author,
            createdAt: comment.createdAt,
            postId: comment.post.id,
          },
          { excludeExtraneousValues: true },
        ),
      ),
    };
  }

  @Patch('comments/:id/status')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: UpdateCommentStatusDto })
  @ApiOkResponse({ type: AdminCommentResponseDto })
  async updateCommentStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCommentStatusDto,
  ): Promise<AdminCommentResponseDto> {
    const comment = await this.adminService.updateCommentStatus(id, dto.status);
    return plainToInstance(
      AdminCommentResponseDto,
      {
        id: comment.id,
        postId: comment.post.id,
        content: comment.content,
        status: comment.status,
        author: comment.author,
        createdAt: comment.createdAt,
      },
      { excludeExtraneousValues: true },
    );
  }

  @Get('bans')
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  findBans(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.adminService.findBans(page, limit);
  }

  @Post('bans')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: CreateAdminBanDto })
  async createBan(@Request() req: any, @Body() dto: CreateAdminBanDto) {
    const ban = await this.adminService.createBan(req.user.id, dto);
    return {
      id: ban.id,
      userId: ban.userId,
      serverId: ban.serverId,
      bannedBy: ban.bannedBy,
      cause: ban.cause,
      banTimeStart: ban.banTimeStart,
      banTimeEnd: ban.banTimeEnd,
    };
  }

  @Patch('bans/:id')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: UpdateAdminBanDto })
  updateBan(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAdminBanDto,
  ) {
    return this.adminService.updateBan(id, dto);
  }

  @Delete('bans/:id')
  deleteBan(@Param('id', ParseIntPipe) id: number) {
    return this.adminService.deleteBan(id);
  }

  private toUserResponse(
    user: Awaited<ReturnType<AdminService['findUserById']>>,
  ): UserResponseDto {
    const badges = user.userBadges?.map((userBadge) => ({
      id: userBadge.badge.id,
      name: userBadge.badge.name,
      iconUrl: userBadge.badge.iconUrl,
      description: userBadge.badge.description,
      category: userBadge.badge.category,
      awardedAt: userBadge.awardedAt,
    }));

    return plainToInstance(
      UserResponseDto,
      {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        isOnline: user.isOnline,
        email: user.email,
        roles: user.userRoles.map(({ role }) => role),
        balance: user.balance,
        createdAt: user.createdAt,
        profileInfo: user.profileInfo,
        telegramLink: user.telegramLink,
        discordLink: user.discordLink,
        userCustoms: user.userCustoms,
        badges,
      },
      { excludeExtraneousValues: true },
    );
  }
}
