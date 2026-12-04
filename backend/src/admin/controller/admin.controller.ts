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
import type { Request as ExpressRequest } from 'express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  AdminBanDto,
  AdminAuditLogDto,
  AdminCommentDto,
  AdminDashboardDto,
  AdminTransactionDto,
  AdminUserDetailsDto,
  CommentStatus,
  PaginatedResponseDto,
  ServerAssignableUserDto,
  TransactionStatus,
  UserAction,
} from '@galaux/core-types';
import { plainToInstance } from 'class-transformer';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../../auth/guards/admin.guard';
import { UpdateUserDto } from '../../users/dto/UpdateUser.dto';
import { UserResponseDto } from '../../users/dto/UserResponse.dto';
import { PostResponseDto } from '../../posts/dto/PostResponse.dto';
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
  getDashboard(): Promise<AdminDashboardDto> {
    return this.adminService.getDashboard();
  }

  @Get('logs')
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20, maximum: 100 })
  @ApiQuery({ name: 'action', required: false, enum: UserAction })
  @ApiQuery({ name: 'userId', required: false, example: 42 })
  async findAuditLogs(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('action') action?: UserAction,
    @Query('userId') userIdValue?: string,
  ): Promise<PaginatedResponseDto<AdminAuditLogDto>> {
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      throw new BadRequestException('Invalid audit log pagination');
    }
    if (action && !Object.values(UserAction).includes(action)) {
      throw new BadRequestException('Invalid audit log action');
    }

    let userId: number | undefined;
    if (userIdValue?.trim()) {
      userId = Number(userIdValue);
      if (!Number.isSafeInteger(userId) || userId < 1 || userId > 2147483647) {
        throw new BadRequestException('Invalid audit log user ID');
      }
    }

    const result = await this.adminService.findAuditLogs(
      page,
      limit,
      action,
      userId,
    );

    return {
      ...result,
      data: result.data.map((log) => ({
        id: log.id,
        userId: log.userId,
        user: log.user
          ? {
              id: log.user.id,
              username: log.user.username,
              displayName: log.user.displayName,
              isOnline: log.user.isOnline ?? false,
            }
          : null,
        action: log.action,
        details: log.details,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        createdAt: log.createdAt.toISOString(),
      })),
    };
  }

  @Get('server-users/search')
  @ApiQuery({ name: 'q', required: true, minLength: 2 })
  async searchServerUsers(
    @Query('q') query?: string,
  ): Promise<ServerAssignableUserDto[]> {
    const normalizedQuery = query?.trim();
    if (!normalizedQuery || normalizedQuery.length < 2) {
      throw new BadRequestException(
        'Search query must contain at least 2 characters',
      );
    }

    return this.adminService.findAssignableServerUsers(normalizedQuery);
  }

  @Get('transactions')
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 20 })
  @ApiQuery({ name: 'status', required: false, enum: TransactionStatus })
  findTransactions(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('status') status?: TransactionStatus,
  ): Promise<PaginatedResponseDto<AdminTransactionDto>> {
    if (status && !Object.values(TransactionStatus).includes(status)) {
      throw new BadRequestException('Invalid transaction status');
    }
    return this.adminService.findTransactions(page, limit, status);
  }

  @Get('users/:id')
  async findUserDetails(
    @Param('id', ParseIntPipe) id: number,
    @Query('postsPage', new DefaultValuePipe(1), ParseIntPipe)
    postsPage: number,
    @Query('commentsPage', new DefaultValuePipe(1), ParseIntPipe)
    commentsPage: number,
    @Query('transactionsPage', new DefaultValuePipe(1), ParseIntPipe)
    transactionsPage: number,
    @Query('bansPage', new DefaultValuePipe(1), ParseIntPipe) bansPage: number,
    @Query('logsPage', new DefaultValuePipe(1), ParseIntPipe) logsPage: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ): Promise<AdminUserDetailsDto> {
    const details = await this.adminService.findUserDetails(
      id,
      {
        posts: postsPage,
        comments: commentsPage,
        transactions: transactionsPage,
        bans: bansPage,
        logs: logsPage,
      },
      limit,
    );

    return {
      user: this.toUserResponse(details.user),
      account: {
        minecraftUuid: details.user.minecraftUuid,
        lastSeen: details.user.lastSeen?.toISOString() ?? null,
        isBanned: details.user.isBanned,
        updatedAt: details.user.updatedAt.toISOString(),
      },
      posts: {
        ...details.posts,
        data: details.posts.data.map((post) =>
          plainToInstance(
            PostResponseDto,
            {
              ...post,
              images: (post.postImages ?? []).map((image) => ({
                id: image.id,
                imageUrl: image.imageUrl,
                orderIndex: image.orderIndex ?? 0,
              })),
              likesCount: post.postLikes?.length ?? 0,
              isLikedByMe: false,
              createdAt: post.createdAt.toISOString(),
            },
            { excludeExtraneousValues: true },
          ),
        ),
      },
      comments: {
        ...details.comments,
        data: details.comments.data.map((comment) =>
          plainToInstance(
            AdminCommentResponseDto,
            {
              id: comment.id,
              postId: comment.post.id,
              content: comment.content,
              status: comment.status,
              author: comment.author,
              createdAt: comment.createdAt.toISOString(),
            },
            { excludeExtraneousValues: true },
          ),
        ),
      },
      transactions: {
        ...details.transactions,
        data: details.transactions.data.map((transaction) => ({
          id: transaction.id,
          user: {
            id: transaction.user.id,
            username: transaction.user.username,
            displayName: transaction.user.displayName,
            isOnline: transaction.user.isOnline ?? false,
          },
          productId: transaction.productId,
          productName: transaction.product.name,
          amount: Number(transaction.amount),
          status: transaction.status,
          createdAt: transaction.createdAt.toISOString(),
          externalPaymentId: transaction.externalPaymentId,
        })),
      },
      bans: {
        ...details.bans,
        data: details.bans.data.map((ban) => ({
          id: ban.id,
          user: {
            id: ban.user.id,
            username: ban.user.username,
            displayName: ban.user.displayName,
            isOnline: ban.user.isOnline ?? false,
          },
          server: { id: ban.server.id, name: ban.server.name },
          serverId: ban.serverId,
          bannedBy: {
            id: ban.bannedByAdmin.id,
            username: ban.bannedByAdmin.username,
            displayName: ban.bannedByAdmin.displayName,
            isOnline: ban.bannedByAdmin.isOnline ?? false,
          },
          cause: ban.cause,
          banTimeStart: ban.banTimeStart.toISOString(),
          banTimeEnd: ban.banTimeEnd?.toISOString() ?? null,
        })),
      },
      logs: {
        ...details.logs,
        data: details.logs.data.map((log) => ({
          id: log.id,
          action: log.action,
          details: log.details,
          ipAddress: log.ipAddress,
          createdAt: log.createdAt.toISOString(),
        })),
      },
    };
  }

  @Patch('users/:id')
  @UsePipes(new ValidationPipe())
  @ApiBody({ type: UpdateUserDto })
  @ApiOkResponse({ type: UserResponseDto })
  async updateUserProfile(
    @Request() req: ExpressRequest & { user: { id: number } },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    return this.toUserResponse(
      await this.userService.updateProfile(id, dto, {
        actorUserId: req.user.id,
        ipAddress: req.ip ?? null,
        userAgent: req.get('user-agent') ?? null,
      }),
    );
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
  ): Promise<PaginatedResponseDto<AdminCommentDto>> {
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
            createdAt: comment.createdAt.toISOString(),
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
        createdAt: comment.createdAt.toISOString(),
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
  ): Promise<PaginatedResponseDto<AdminBanDto>> {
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
