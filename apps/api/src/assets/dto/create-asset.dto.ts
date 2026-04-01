import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { AssetType } from '../../generated/prisma';

export class CreateAssetDto {
  @ApiProperty({ enum: AssetType, example: 'STOCK' })
  @IsEnum(AssetType)
  type: AssetType;

  @ApiProperty({ example: 'AAPL', maxLength: 20 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  symbol: string;

  @ApiProperty({ example: 10.5 })
  @IsNumber()
  amount: number;

  @ApiPropertyOptional({
    example: '2026-01-30',
    description: 'Purchase date (ISO format). Defaults to today.',
  })
  @IsDateString()
  @IsOptional()
  purchaseDate?: string;

  @ApiPropertyOptional({ example: 'Long-term investment', maxLength: 500 })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  description?: string;
}
