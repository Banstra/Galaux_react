import { UserRole } from '@galaux/core-types';

export interface IUser {
  id: number;
  username: string;
  role: UserRole;
}
