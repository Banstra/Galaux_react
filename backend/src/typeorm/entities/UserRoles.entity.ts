import {
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { UserRole } from '@galaux/core-types';
import { UsersEntity } from './Users.entity';

@Index('user_roles_role_idx', ['role'])
@Entity('user_roles', { schema: 'public' })
export class UserRolesEntity {
  @PrimaryColumn('integer', { name: 'user_id' })
  userId!: number;

  @PrimaryColumn('enum', {
    name: 'role',
    enum: UserRole,
    enumName: 'roles',
  })
  role!: UserRole;

  @ManyToOne(() => UsersEntity, (user) => user.userRoles, {
    onDelete: 'CASCADE',
  })
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'id' }])
  user!: UsersEntity;
}
