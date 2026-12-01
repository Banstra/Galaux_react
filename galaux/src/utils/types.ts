import { UserRole } from '@galaux/core-types';

export interface IUser {
  id: string;
  username: string;
  role: UserRole;
}
