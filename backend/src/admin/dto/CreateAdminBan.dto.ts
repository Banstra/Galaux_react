import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateAdminBanDto {
  @ApiProperty({ example: 12 })
  @IsInt()
  userId: number;

  @ApiProperty({ example: 3 })
  @IsInt()
  serverId: number;

  @ApiProperty({
    example: 'Нарушение правил сервера',
    required: false,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  @MaxLength(255)
  cause?: string | null;

  @ApiProperty({
    example: '2027-01-01T00:00:00.000Z',
    required: false,
    nullable: true,
  })
  @IsDateString()
  @IsOptional()
  banTimeEnd?: string | null;
}
