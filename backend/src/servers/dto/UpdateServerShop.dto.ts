import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateServerShopDto {
  @ApiProperty({ example: false })
  @IsBoolean()
  isActive: boolean;
}
