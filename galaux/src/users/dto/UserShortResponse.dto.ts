import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Transform } from 'class-transformer';
import { UserShortDto } from '@galaux/core-types';

@Exclude()
export class UserShortResponseDto implements UserShortDto {
  @Expose()
  @ApiProperty({ description: 'ID пользователя', example: 1 })
  id: number;
  @Expose()
  @ApiProperty({ description: 'Имя пользователя', example: 'testUser123' })
  username: string;
  @Expose()
  @ApiProperty({
    description: 'Отображаемое имя',
    example: null,
    required: false,
  })
  displayName: string | null;
  @Expose()
  @Transform(({ obj }) => obj.userCustoms?.avatarUrl || obj.avatarUrl || null)
  @ApiProperty({
    description: 'URL аватара',
    example: 'https://cdn.example.com/avatars/1.png',
    nullable: true,
  })
  avatarUrl: string | null;
  @Expose()
  @ApiProperty({ description: 'Онлайн ли пользователь', example: false })
  isOnline: boolean;
}
