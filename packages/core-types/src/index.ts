export enum UserRole {
    PLAYER = 'PLAYER',
    MODERATOR = 'MODERATOR',
    ADMIN = 'ADMIN',
}

export interface UserDto {
    id: number;
    username: string;
    role: UserRole;
    balance: number;
}

export interface ServerDto {
    id: number;
    name: string;
    ip: string;
    status: 'online' | 'offline';
    onlinePlayers: number;
    maxPlayers: number;
}

export interface LoginResponse {
    accessToken: string;
    refreshToken: string;
    user: UserDto;
}