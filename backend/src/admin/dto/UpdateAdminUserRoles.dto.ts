import { ApiProperty } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsEnum } from 'class-validator';
import { UserRole } from '@galaux/core-types';

export class UpdateAdminUserRolesDto {
  @ApiProperty({
    enum: UserRole,
    isArray: true,
    example: [UserRole.PLAYER, UserRole.MODERATOR],
  })
  @IsArray()
  @ArrayUnique()
  @IsEnum(UserRole, { each: true })
  roles: UserRole[];
}
