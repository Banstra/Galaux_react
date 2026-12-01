import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import { MessageResponseDto } from './MessageResponse.dto';

@Exclude()
export class PaginatedMessageResponseDto {
  @Expose()
  @Type(() => MessageResponseDto)
  @ApiProperty({ type: [MessageResponseDto] })
  data: MessageResponseDto[];

  @Expose()
  @ApiProperty({ example: 100 })
  total: number;

  @Expose()
  @ApiProperty({ example: 1 })
  page: number;

  @Expose()
  @ApiProperty({ example: 30 })
  limit: number;
}
