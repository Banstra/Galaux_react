import { IsEnum } from 'class-validator';
import { FriendshipStatus } from '@galaux/core-types';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateFriendshipDto {
  @ApiProperty({
    description: 'Статус запроса',
    example: FriendshipStatus.ACCEPTED,
    enum: FriendshipStatus,
  })
  @IsEnum(FriendshipStatus)
  status: FriendshipStatus;
}
