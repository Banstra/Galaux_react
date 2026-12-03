import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAdminBanDto {
  @ApiProperty({
    example: 'Повторное нарушение правил',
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
