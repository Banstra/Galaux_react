import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import {
  ProductDto,
  ProductStatus,
  ServerShopDetailsDto,
} from '@galaux/core-types';

@Exclude()
export class ProductResponseDto implements ProductDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: 1 })
  shopId: number;

  @Expose()
  @ApiProperty({ example: 'VIP на 30 дней' })
  name: string;

  @Expose()
  @ApiProperty({ example: 9.99 })
  price: number;

  @Expose()
  @ApiProperty({ enum: ProductStatus })
  status: ProductStatus;

  @Expose()
  @ApiProperty({ example: 'Описание товара', nullable: true })
  description: string | null;

  @Expose()
  @ApiProperty({ example: 'https://example.com/product.png', nullable: true })
  iconUrl: string | null;

}

@Exclude()
export class ServerShopDetailsResponseDto implements ServerShopDetailsDto {
  @Expose()
  @ApiProperty({ example: 1 })
  id: number;

  @Expose()
  @ApiProperty({ example: true })
  isActive: boolean;

  @Expose()
  @ApiProperty({ example: '2026-01-01T12:00:00.000Z' })
  createdAt: string;

  @Expose()
  @ApiProperty({ example: 1 })
  serverId: number;

  @Expose()
  @ApiProperty({ example: 'Galaux Main' })
  serverName: string;

  @Expose()
  @Type(() => ProductResponseDto)
  @ApiProperty({ type: [ProductResponseDto] })
  products: ProductResponseDto[];
}
