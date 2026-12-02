import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import { FriendshipStatus, FriendshipDto } from '@galaux/core-types';
import { UserShortResponseDto } from '../../users/dto/UserShortResponse.dto';

@Exclude()
export class FriendshipResponseDto implements FriendshipDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @Type(() => UserShortResponseDto)
  @ApiProperty({ type: UserShortResponseDto })
  requester: UserShortResponseDto;

  @Expose()
  @Type(() => UserShortResponseDto)
  @ApiProperty({ type: UserShortResponseDto })
  addressee: UserShortResponseDto;

  @Expose()
  @ApiProperty({ enum: FriendshipStatus, example: FriendshipStatus.PENDING })
  status: FriendshipStatus;

  @Expose()
  @ApiProperty({ example: '2026-12-02T10:00:00Z' })
  createdAt: string;
}
