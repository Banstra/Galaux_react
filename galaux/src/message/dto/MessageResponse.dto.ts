import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class MessageResponseDto {
  @Expose()
  @ApiProperty({ example: '1' })
  id: string;

  @Expose()
  @ApiProperty({ example: '3' })
  senderId: string;

  @Expose()
  @ApiProperty({ example: '5' })
  receiverId: string;

  @Expose()
  @ApiProperty({ example: 'Привет, как дела?' })
  content: string;

  @Expose()
  @ApiProperty({ example: '2026-12-01T18:09:14.101Z', nullable: true })
  readAt: Date | null;

  @Expose()
  @ApiProperty({ example: '2026-12-01T18:09:14.101Z' })
  createdAt: Date;
}
