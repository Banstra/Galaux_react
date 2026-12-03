import { ApiProperty } from '@nestjs/swagger';
import { ServerOwnerRole } from '@galaux/core-types';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';

export class CreateServerMemberDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  userId: number;

  @ApiProperty({ enum: ServerOwnerRole, required: false })
  @IsOptional()
  @IsEnum(ServerOwnerRole)
  role?: ServerOwnerRole;
}
