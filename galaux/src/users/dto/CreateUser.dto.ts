import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  MinLength,
  IsEmail,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({
    description: 'Имя пользователя',
    example: 'testUser123',
    maxLength: 50,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50, {
    message: 'Имя пользователя не должно превышать 50 символов',
  })
  username: string;

  @ApiProperty({
    description: 'Пароль пользователя (минимум 6 символов)',
    example: 'mySecretPassword123',
    minLength: 6,
    writeOnly: true,
  })
  @IsString()
  @MinLength(6, { message: 'Пароль должен быть больше 6 символов' })
  password: string;

  @ApiProperty({
    description: 'Электронная почта пользователя',
    example: 'test@example.com',
  })
  @IsEmail({}, { message: 'Некорректный формат email' })
  @IsNotEmpty()
  email: string;
}
