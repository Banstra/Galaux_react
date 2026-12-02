export interface Server {
    id: number;
    name: string;
    ip: string;
    status: 'online' | 'offline';
    onlinePlayers: number;
    maxPlayers: number;
}

export interface UserProfile {
    id: number;
    username: string;
    balance: number;
    role: string;
    badges: string[];
}