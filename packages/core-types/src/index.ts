export enum UserRole { ADMIN = 'ADMIN', PLAYER = 'PLAYER', MODERATOR = 'MODERATOR', OPERATOR = 'OPERATOR', SUPPORT = 'SUPPORT', OWNER = 'OWNER' }
export enum ServerOwnerRole { OWNER = 'OWNER', ADMIN = 'ADMIN', MODERATOR = 'MODERATOR', OPERATOR = 'OPERATOR', SUPPORT = 'SUPPORT' }
export enum TransactionStatus { PENDING = 'PENDING', SUCCESS = 'SUCCESS', FAILED = 'FAILED', REFUNDED = 'REFUNDED' }
export enum ProductStatus { IN_STOCK = 'IN_STOCK', OUT_OF_STOCK = 'OUT_OF_STOCK' }
export enum CommentStatus { PENDING = 'PENDING', APPROVED = 'APPROVED', DECLINED = 'DECLINED' }
export enum FriendshipStatus { PENDING = 'PENDING', ACCEPTED = 'ACCEPTED', DECLINED = 'DECLINED', BLOCKED = 'BLOCKED' }
export enum UserAction {
    LOGIN = 'LOGIN',
    LOGOUT = 'LOGOUT',
    REGISTER = 'REGISTER',
    PASSWORD_CHANGE = 'PASSWORD_CHANGE',
    PROFILE_UPDATE = 'PROFILE_UPDATE',
    PURCHASE = 'PURCHASE',
    PURCHASE_FAILED = 'PURCHASE_FAILED',
    REFUND = 'REFUND',
    BALANCE_TOPUP = 'BALANCE_TOPUP',
    POST_CREATE = 'POST_CREATE',
    POST_LIKE = 'POST_LIKE',
    POST_UNLIKE = 'POST_UNLIKE',
    POST_UPDATE = 'POST_UPDATE',
    POST_DELETE = 'POST_DELETE',
    COMMENT_CREATE = 'COMMENT_CREATE',
    COMMENT_LIKE = 'COMMENT_LIKE',
    COMMENT_UNLIKE = 'COMMENT_UNLIKE',
    COMMENT_DELETE = 'COMMENT_DELETE',
    BAN = 'BAN',
    UNBAN = 'UNBAN',
    WARN = 'WARN',
    FRIEND_REQUEST = 'FRIEND_REQUEST',
    FRIEND_ACCEPT = 'FRIEND_ACCEPT',
    FRIEND_DECLINE = 'FRIEND_DECLINE',
    FRIEND_BLOCK = 'FRIEND_BLOCK',
    FRIEND_REMOVE = 'FRIEND_REMOVE',
    SERVER_CREATE = 'SERVER_CREATE',
    SERVER_UPDATE = 'SERVER_UPDATE',
    SERVER_DELETE = 'SERVER_DELETE',
    SERVER_ACCESS_DENIED = 'SERVER_ACCESS_DENIED',
    SERVER_MOD_ADD = 'SERVER_MOD_ADD'
}
export enum CosmeticsCategory { EVENT = 'EVENT', ACHIEVEMENT = 'ACHIEVEMENT', LAUNCHER_AGE = 'LAUNCHER_AGE', SHOP = 'SHOP', OTHER = 'OTHER' }

export interface UserCustomsDto {
    avatarUrl: string | null;
    skinUrl: string | null;
    bio: string | null;
    activeBannerId: number | null;
}
export interface UserShortDto {
    id: number;
    username: string;
    displayName: string | null;
    isOnline: boolean;
}

export interface UserDto extends UserShortDto {
    email: string;
    roles: UserRole[];
    balance: number;
    createdAt: string;
}

export interface UserProfileDto extends UserDto {
    profileInfo: string | null;
    telegramLink: string | null;
    discordLink: string | null;
    customs: UserCustomsDto | null;
    badges: UserBadgeDto[];
}

export interface AuthResponseDto {
    accessToken: string;
    refreshToken: string;
    user: UserShortDto;
}

export interface BadgeDto {
    id: number;
    name: string;
    iconUrl: string;
    description: string | null;
    category: CosmeticsCategory;
}

export interface UserBadgeDto extends BadgeDto {
    awardedAt: string;
}

export interface CosmeticBannerDto {
    id: number;
    name: string;
    imageUrl: string;
    isAnimated: boolean;
    obtainMethod: CosmeticsCategory;
}

export interface McVersionDto {
    id: number;
    name: string;
    releaseVersion: string | null;
    downloadLink: string | null;
}

export interface ModEngineVersionDto {
    id: number;
    engineName: string;
    version: string;
    mcVersionId: string;
}

export interface ModDto {
    id: number;
    name: string;
    slug: string | null;
    description: string | null;
    iconUrl: string | null;
    version: string;
}

export interface ModCatalogDto {
    id: number;
    name: string;
    slug: string | null;
    description: string | null;
    iconUrl: string | null;
    modrinthId: string | null;
    curseforgeId: string | null;
    mcVersionIds: number[];
}

export interface ModpackDto {
    id: number;
    name: string;
    description: string | null;
    iconUrl: string | null;
    mcVersion: string;
    version: string;
    mods: ModDto[];
}

export interface ModpackSummaryDto {
    id: number;
    name: string;
    description: string | null;
    iconUrl: string | null;
    mcVersion: string;
    version: string;
    modsCount: number;
}

export interface ServerMinecraftVersionDto {
    id: number;
    name: string;
    releaseVersion: string | null;
    downloadLink: string | null;
}

export interface ServerMemberDto {
    user: UserShortDto & { avatarUrl?: string | null };
    role: ServerOwnerRole;
}

export interface ServerAssignableUserDto extends UserShortDto {
    avatarUrl: string | null;
    roles: UserRole[];
}

export interface ServerShopDto {
    id: number;
    isActive: boolean;
    createdAt: string;
}

export interface ServerShopDetailsDto extends ServerShopDto {
    serverId: number;
    serverName: string;
    products: ProductDto[];
}

export interface ServerDto {
    id: number;
    name: string;
    ip: string;
    status: string;
    description: string | null;
    isWhitelist: boolean;
    onlinePlayers: number;
    maxPlayers: number | null;
    mcVersion: ServerMinecraftVersionDto | null;
    modpack: ModpackSummaryDto | null;
    members: ServerMemberDto[];
    shop: ServerShopDto | null;
}

export interface ServerStatsDto {
    recordedAt: string;
    playerCount: string;
}

export interface PostImageDto {
    id: number;
    imageUrl: string;
    orderIndex: number;
}

export interface PostDto {
    id: number;
    serverId: number | null;
    author: UserShortDto;
    title: string;
    content: string;
    images: PostImageDto[];
    createdAt: string;
    likesCount: number;
    isLikedByMe: boolean;
}

export interface CommentDto {
    id: number;
    postId: number;
    author: UserShortDto;
    content: string;
    status: CommentStatus;
    createdAt: string;
    likesCount: number;
    isLikedByMe: boolean;
}

export interface FriendshipDto {
    id: number;
    requester: UserShortDto;
    addressee: UserShortDto;
    status: FriendshipStatus;
    createdAt: string;
}

export interface MessageAttachmentDto {
    id: number;
    fileUrl: string;
    fileType: string | null;
    fileSize: number | null;
}

export interface MessageDto {
    id: number;
    senderId: number;
    receiverId: number;
    content: string;
    attachments: MessageAttachmentDto[];
    reactions: Record<string, number>;
    readAt: string | null;
    createdAt: string;
}

export interface BanDto {
    id: number;
    user: UserShortDto;
    serverId: number;
    bannedBy: UserShortDto;
    cause: string | null;
    banTimeStart: string;
    banTimeEnd: string | null;
}

export interface ShopDto {
    id: number;
    serverId: number;
    isActive: boolean;
}

export interface ProductDto {
    id: number;
    shopId: number;
    name: string;
    price: number;
    status: ProductStatus;
    description: string | null;
    iconUrl: string | null;
}

export interface TransactionDto {
    id: number;
    user: UserShortDto;
    productId: number;
    amount: number;
    status: TransactionStatus;
    createdAt: string;
    externalPaymentId: string | null;
}

export interface UserLogDto {
    id: number;
    action: UserAction;
    details: Record<string, any>; // JSONB
    ipAddress: string | null;
    createdAt: string;
}

export * from './admin';
