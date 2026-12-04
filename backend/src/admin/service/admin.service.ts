import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  CommentStatus,
  AdminBanDto,
  AdminDashboardDto,
  AdminTransactionDto,
  PaginatedResponseDto,
  ServerAssignableUserDto,
  TransactionStatus,
  UserAction,
  UserRole,
} from '@galaux/core-types';
import { FindOptionsWhere, ILike, QueryFailedError, Repository } from 'typeorm';
import { BansEntity } from '../../typeorm/entities/Bans.entity';
import { CommentsEntity } from '../../typeorm/entities/Comments.entity';
import { ModpacksEntity } from '../../typeorm/entities/Modpacks.entity';
import { ModsEntity } from '../../typeorm/entities/Mods.entity';
import { PostsEntity } from '../../typeorm/entities/Posts.entity';
import { ServersEntity } from '../../typeorm/entities/Servers.entity';
import { TransactionsEntity } from '../../typeorm/entities/Transactions.entity';
import { UsersEntity } from '../../typeorm/entities/Users.entity';
import { UserRolesEntity } from '../../typeorm/entities/UserRoles.entity';
import { UserLogsEntity } from '../../typeorm/entities/UserLogs.entity';
import { CreateAdminBanDto } from '../dto/CreateAdminBan.dto';
import { UpdateAdminBanDto } from '../dto/UpdateAdminBan.dto';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(UsersEntity)
    private userRepository: Repository<UsersEntity>,
    @InjectRepository(UserRolesEntity)
    private userRolesRepository: Repository<UserRolesEntity>,
    @InjectRepository(PostsEntity)
    private postRepository: Repository<PostsEntity>,
    @InjectRepository(CommentsEntity)
    private commentRepository: Repository<CommentsEntity>,
    @InjectRepository(BansEntity)
    private banRepository: Repository<BansEntity>,
    @InjectRepository(ServersEntity)
    private serverRepository: Repository<ServersEntity>,
    @InjectRepository(ModsEntity)
    private modRepository: Repository<ModsEntity>,
    @InjectRepository(ModpacksEntity)
    private modpackRepository: Repository<ModpacksEntity>,
    @InjectRepository(TransactionsEntity)
    private transactionRepository: Repository<TransactionsEntity>,
    @InjectRepository(UserLogsEntity)
    private userLogRepository: Repository<UserLogsEntity>,
  ) {}

  async getDashboard(): Promise<AdminDashboardDto> {
    const [
      users,
      posts,
      comments,
      pendingComments,
      servers,
      mods,
      modpacks,
      bans,
      activeBans,
      transactions,
    ] = await Promise.all([
      this.userRepository.count(),
      this.postRepository.count(),
      this.commentRepository.count(),
      this.commentRepository.count({
        where: { status: CommentStatus.PENDING },
      }),
      this.serverRepository.count(),
      this.modRepository.count(),
      this.modpackRepository.count(),
      this.banRepository.count(),
      this.banRepository
        .createQueryBuilder('ban')
        .where('ban.banTimeEnd IS NULL OR ban.banTimeEnd > :now', {
          now: new Date(),
        })
        .getCount(),
      this.transactionRepository.count(),
    ]);

    return {
      users,
      posts,
      comments,
      pendingComments,
      servers,
      mods,
      modpacks,
      bans,
      activeBans,
      transactions,
    };
  }

  async findAuditLogs(
    page: number,
    limit: number,
    action?: UserAction,
    userId?: number,
  ) {
    const where: FindOptionsWhere<UserLogsEntity> = {};
    if (action) where.action = action;
    if (userId !== undefined) where.userId = userId;

    const [data, total] = await this.userLogRepository.findAndCount({
      where,
      relations: { user: true },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC', id: 'DESC' },
    });

    return { data, total, page, limit };
  }

  async findUserById(id: number): Promise<UsersEntity> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: {
        userCustoms: true,
        userBadges: { badge: true },
        userRoles: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findAssignableServerUsers(
    query: string,
  ): Promise<ServerAssignableUserDto[]> {
    const matchingUsers = await this.userRepository.find({
      where: [
        { username: ILike(`%${query}%`) },
        { displayName: ILike(`%${query}%`) },
      ],
      relations: { userCustoms: true, userRoles: true },
      take: 20,
      order: { username: 'ASC' },
    });

    return matchingUsers.map((user) => ({
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      isOnline: user.isOnline ?? false,
      avatarUrl: user.userCustoms?.avatarUrl ?? null,
      roles: (user.userRoles ?? []).map(({ role }) => role),
    }));
  }

  async findUserDetails(
    id: number,
    pages: {
      posts: number;
      comments: number;
      transactions: number;
      bans: number;
      logs: number;
    },
    limit = 10,
  ) {
    const user = await this.findUserById(id);
    const [posts, comments, transactions, bans, logs] = await Promise.all([
      this.postRepository.findAndCount({
        where: { author: { id } },
        relations: { author: { userCustoms: true }, postImages: true, postLikes: true },
        skip: (pages.posts - 1) * limit,
        take: limit,
        order: { createdAt: 'DESC' },
      }),
      this.commentRepository.findAndCount({
        where: { author: { id } },
        relations: { author: { userCustoms: true }, post: true },
        skip: (pages.comments - 1) * limit,
        take: limit,
        order: { createdAt: 'DESC' },
      }),
      this.transactionRepository.findAndCount({
        where: { userId: id },
        relations: { user: true, product: true },
        skip: (pages.transactions - 1) * limit,
        take: limit,
        order: { createdAt: 'DESC' },
      }),
      this.banRepository.findAndCount({
        where: { userId: id },
        relations: { user: true, server: true, bannedByAdmin: true },
        skip: (pages.bans - 1) * limit,
        take: limit,
        order: { banTimeStart: 'DESC' },
      }),
      this.userLogRepository.findAndCount({
        where: { userId: id },
        skip: (pages.logs - 1) * limit,
        take: limit,
        order: { createdAt: 'DESC' },
      }),
    ]);

    return {
      user,
      posts: { data: posts[0], total: posts[1], page: pages.posts, limit },
      comments: { data: comments[0], total: comments[1], page: pages.comments, limit },
      transactions: {
        data: transactions[0],
        total: transactions[1],
        page: pages.transactions,
        limit,
      },
      bans: { data: bans[0], total: bans[1], page: pages.bans, limit },
      logs: { data: logs[0], total: logs[1], page: pages.logs, limit },
    };
  }

  async updateUserRoles(id: number, roles: UserRole[]): Promise<UsersEntity> {
    await this.findUserById(id);
    const uniqueRoles = [...new Set(roles)];

    await this.userRolesRepository.manager.transaction(async (manager) => {
      const userRolesRepository = manager.getRepository(UserRolesEntity);
      const currentRoles = await userRolesRepository.find({
        where: { userId: id },
      });

      if (
        currentRoles.some(({ role }) => role === UserRole.ADMIN) &&
        !uniqueRoles.includes(UserRole.ADMIN)
      ) {
        const adminCount = await userRolesRepository.count({
          where: { role: UserRole.ADMIN },
        });
        if (adminCount <= 1) {
          throw new BadRequestException(
            'Cannot remove the last administrator role',
          );
        }
      }

      await userRolesRepository.delete({ userId: id });
      if (uniqueRoles.length > 0) {
        await userRolesRepository.insert(
          uniqueRoles.map((role) => ({ userId: id, role })),
        );
      }
    });

    return this.findUserById(id);
  }

  async deleteUser(id: number, requestingAdminId: number) {
    if (id === requestingAdminId) {
      throw new BadRequestException('You cannot delete your own account');
    }
    const user = await this.findUserById(id);
    if (user.userRoles.some(({ role }) => role === UserRole.ADMIN)) {
      const adminCount = await this.userRolesRepository.count({
        where: { role: UserRole.ADMIN },
      });
      if (adminCount <= 1) {
        throw new BadRequestException('Cannot delete the last administrator');
      }
    }

    try {
      await this.userRepository.remove(user);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        error.driverError?.code === '23503'
      ) {
        throw new ConflictException(
          'Cannot delete a user that has related records',
        );
      }
      throw error;
    }
    return { message: 'User deleted successfully' };
  }

  async findComments(page = 1, limit = 20, status?: CommentStatus) {
    const [data, total] = await this.commentRepository.findAndCount({
      where: status ? { status } : {},
      relations: { author: { userCustoms: true }, post: true },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });
    return { data, total, page, limit };
  }

  async findTransactions(
    page = 1,
    limit = 20,
    status?: TransactionStatus,
  ): Promise<PaginatedResponseDto<AdminTransactionDto>> {
    const [data, total] = await this.transactionRepository.findAndCount({
      where: status ? { status } : {},
      relations: { user: true, product: true },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return {
      data: data.map((transaction) => ({
        id: transaction.id,
        user: this.toShortUser(transaction.user),
        productId: transaction.productId,
        productName: transaction.product.name,
        amount: Number(transaction.amount),
        status: transaction.status,
        createdAt: transaction.createdAt.toISOString(),
        externalPaymentId: transaction.externalPaymentId,
      })),
      total,
      page,
      limit,
    };
  }

  async updateCommentStatus(id: number, status: CommentStatus) {
    const comment = await this.commentRepository.findOne({
      where: { id },
      relations: { author: { userCustoms: true }, post: true },
    });
    if (!comment) throw new NotFoundException('Comment not found');
    comment.status = status;
    return this.commentRepository.save(comment);
  }

  async findBans(
    page = 1,
    limit = 20,
  ): Promise<PaginatedResponseDto<AdminBanDto>> {
    const [data, total] = await this.banRepository.findAndCount({
      relations: { user: true, server: true, bannedByAdmin: true },
      skip: (page - 1) * limit,
      take: limit,
      order: { banTimeStart: 'DESC' },
    });
    return {
      data: data.map((ban) => ({
        id: ban.id,
        user: this.toShortUser(ban.user),
        server: { id: ban.server.id, name: ban.server.name },
        serverId: ban.serverId,
        bannedBy: this.toShortUser(ban.bannedByAdmin),
        cause: ban.cause,
        banTimeStart: ban.banTimeStart.toISOString(),
        banTimeEnd: ban.banTimeEnd?.toISOString() ?? null,
      })),
      total,
      page,
      limit,
    };
  }

  async createBan(
    bannedBy: number,
    dto: CreateAdminBanDto,
  ): Promise<BansEntity> {
    const [user, server, admin] = await Promise.all([
      this.userRepository.findOne({ where: { id: dto.userId } }),
      this.serverRepository.findOne({ where: { id: dto.serverId } }),
      this.userRepository.findOne({ where: { id: bannedBy } }),
    ]);
    if (!user) throw new NotFoundException('User to ban not found');
    if (!server) throw new NotFoundException('Server not found');
    if (!admin) throw new NotFoundException('Administrator not found');

    const banTimeEnd = dto.banTimeEnd ? new Date(dto.banTimeEnd) : null;
    if (banTimeEnd && banTimeEnd <= new Date()) {
      throw new BadRequestException('Ban end time must be in the future');
    }

    return this.banRepository.save(
      this.banRepository.create({
        userId: user.id,
        serverId: server.id,
        bannedBy: String(admin.id),
        cause: dto.cause ?? null,
        banTimeEnd,
      }),
    );
  }

  async deleteBan(id: number) {
    const ban = await this.banRepository.findOne({ where: { id } });
    if (!ban) throw new NotFoundException('Ban not found');
    await this.banRepository.remove(ban);
    return { message: 'Ban removed successfully' };
  }

  async updateBan(id: number, dto: UpdateAdminBanDto): Promise<BansEntity> {
    const ban = await this.banRepository.findOne({ where: { id } });
    if (!ban) throw new NotFoundException('Ban not found');

    if (dto.cause !== undefined) ban.cause = dto.cause;
    if (dto.banTimeEnd !== undefined) {
      const banTimeEnd = dto.banTimeEnd ? new Date(dto.banTimeEnd) : null;
      if (banTimeEnd && banTimeEnd <= new Date()) {
        throw new BadRequestException('Ban end time must be in the future');
      }
      ban.banTimeEnd = banTimeEnd;
    }

    return this.banRepository.save(ban);
  }

  private toShortUser(user: UsersEntity) {
    return {
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      isOnline: user.isOnline ?? false,
    };
  }
}
