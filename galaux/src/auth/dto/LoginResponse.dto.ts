import { ApiProperty } from '@nestjs/swagger';
import * as coreTypes from '@galaux/core-types';
import { UserResponseDto } from './UserResponse.dto';

export class LoginResponseDto implements coreTypes.AuthResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIs...',
    description: 'JWT токен доступа',
  })
  accessToken: string;

  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIs...',
    description: 'JWT токен обновления',
  })
  refreshToken: string;

  @ApiProperty({
    description: 'Данные авторизованного пользователя',
    type: () => UserResponseDto,
  })
  user: coreTypes.UserDto;
}
