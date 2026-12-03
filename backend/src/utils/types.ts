import { UserRole } from '@galaux/core-types';

export interface IUser {
  id: number;
  username: string;
  roles: UserRole[];
}
