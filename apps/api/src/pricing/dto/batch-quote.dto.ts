import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';
import { AssetType } from '../../generated/prisma';

export class AssetQuoteItem {
  @ApiProperty({ enum: AssetType, example: 'STOCK' })
  @IsEnum(AssetType)
  type: AssetType;

  @ApiProperty({ example: 'AAPL' })
  @IsString()
  @IsNotEmpty()
  symbol: string;
}

export class BatchQuoteDto {
  @ApiProperty({ type: [AssetQuoteItem] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => AssetQuoteItem)
  assets: AssetQuoteItem[];
}
