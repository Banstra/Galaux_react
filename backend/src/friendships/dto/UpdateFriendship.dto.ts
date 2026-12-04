import { IsIn } from 'class-validator';
import { FriendshipStatus } from '@galaux/core-types';
import { ApiProperty } from '@nestjs/swagger';

const friendshipResponseStatuses = [
  FriendshipStatus.ACCEPTED,
  FriendshipStatus.DECLINED,
  FriendshipStatus.BLOCKED,
];

export class UpdateFriendshipDto {
  @ApiProperty({
    description: 'Статус запроса',
    example: FriendshipStatus.ACCEPTED,
    enum: friendshipResponseStatuses,
  })
  @IsIn(friendshipResponseStatuses)
  status: FriendshipStatus;
}
