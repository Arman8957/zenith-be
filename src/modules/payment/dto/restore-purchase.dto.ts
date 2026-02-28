import { IsString, IsEnum, IsArray, ValidateNested, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentProvider } from '@prisma/client'; // FIX: Import from Prisma

class GooglePlayPurchase {
  @IsString()
  productId!: string;

  @IsString()
  purchaseToken!: string;

  @IsString()
  orderId!: string;
}

export class RestorePurchaseDto {
  @IsEnum(PaymentProvider)
  platform!: PaymentProvider;

  // Google Play: array of purchases
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GooglePlayPurchase)
  purchases?: GooglePlayPurchase[];

  // Apple: receipt data
  @IsOptional()
  @IsString()
  receiptData?: string;
}