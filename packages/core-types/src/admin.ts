import type {
    BanDto,
    CommentStatus,
    PostDto,
    TransactionDto,
    UserAction,
    UserProfileDto,
    UserShortDto,
} from './index';

export interface PaginatedResponseDto<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
}

export interface AdminDashboardDto {
    users: number;
    posts: number;
    comments: number;
    pendingComments: number;
    servers: number;
    mods: number;
    modpacks: number;
    bans: number;
    activeBans: number;
    transactions: number;
}

export interface AdminCommentDto {
    id: number;
    postId: number;
    content: string;
    status: CommentStatus;
    author: UserShortDto;
    createdAt: string;
}

export interface AdminBanDto extends BanDto {
    server: {
        id: number;
        name: string;
    };
}

export interface AdminTransactionDto extends TransactionDto {
    productName: string;
}

export interface AdminUserLogDto {
    id: number;
    action: UserAction;
    details: object | null;
    ipAddress: string | null;
    createdAt: string;
}

export interface AdminAuditLogDto {
    id: number;
    userId: number | null;
    user: UserShortDto | null;
    action: UserAction;
    details: object | null;
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: string;
}

export interface AdminUserDetailsDto {
    user: UserProfileDto;
    account: {
        minecraftUuid: string | null;
        lastSeen: string | null;
        isBanned: boolean | null;
        updatedAt: string;
    };
    posts: PaginatedResponseDto<PostDto>;
    comments: PaginatedResponseDto<AdminCommentDto>;
    transactions: PaginatedResponseDto<AdminTransactionDto>;
    bans: PaginatedResponseDto<AdminBanDto>;
    logs: PaginatedResponseDto<AdminUserLogDto>;
}
