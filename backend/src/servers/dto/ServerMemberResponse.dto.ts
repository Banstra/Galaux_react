import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import { ServerMemberDto, ServerOwnerRole } from '@galaux/core-types';
import { UserShortResponseDto } from '../../users/dto/UserShortResponse.dto';

@Exclude()
export class ServerMemberResponseDto implements ServerMemberDto {
  @Expose()
  @Type(() => UserShortResponseDto)
  @ApiProperty({ type: UserShortResponseDto })
  user: ServerMemberDto['user'];

  @Expose()
  @ApiProperty({ enum: ServerOwnerRole })
  role: ServerOwnerRole;
}
