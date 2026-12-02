export type Profile = {
  id: number;
  username: string;
  displayName?: string | null;
  email?: string;
  profile_info?: string | null;
  telegram_link?: string | null;
  discord_link?: string | null;
  money?: number;
  offline?: boolean;
  created_at?: string;
  role?: { name?: string } | null;
};

export type Friend = { id: number; username: string };

export type SearchResultUser = {
  id: number;
  username: string;
  displayName?: string | null;
};

export type FriendStatus = 'none' | 'pending' | 'friends';
export type TabKey = 'posts' | 'friends' | 'projects';
