import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class CreateMcVersionDto {
  @ApiProperty({ example: 'Minecraft 1.21.4', maxLength: 255 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: '1.21.4', nullable: true, required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  releaseVersion?: string | null;

  @ApiProperty({
    example: 'https://example.com/minecraft/1.21.4',
    nullable: true,
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsUrl()
  @MaxLength(255)
  downloadLink?: string | null;
}
