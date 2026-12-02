import { ApiProperty } from '@nestjs/swagger';
import { AuthResponseDto } from '@galaux/core-types';
import { UserShortResponseDto } from '../../users/dto/UserShortResponse.dto';

export class LoginResponseDto implements AuthResponseDto {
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
    type: () => UserShortResponseDto,
  })
  user: UserShortResponseDto;
}
