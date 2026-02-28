import { IsString, IsEnum, IsOptional, ValidateIf } from 'class-validator';
import { PaymentProvider } from '@prisma/client'; // FIX: Import from Prisma

export class VerifyPurchaseDto {
  @IsEnum(PaymentProvider)
  platform!: PaymentProvider;

  @IsString()
  productId!: string;

  // Google Play fields
  @ValidateIf((o) => o.platform === PaymentProvider.GOOGLE_PLAY)
  @IsString()
  purchaseToken?: string;

  @ValidateIf((o) => o.platform === PaymentProvider.GOOGLE_PLAY)
  @IsString()
  orderId?: string;

  @ValidateIf((o) => o.platform === PaymentProvider.GOOGLE_PLAY)
  @IsString()
  packageName?: string;

  // Apple fields
  @ValidateIf((o) => o.platform === PaymentProvider.APPLE_APPSTORE)
  @IsString()
  transactionId?: string;

  @ValidateIf((o) => o.platform === PaymentProvider.APPLE_APPSTORE)
  @IsString()
  originalTransactionId?: string;

  @ValidateIf((o) => o.platform === PaymentProvider.APPLE_APPSTORE)
  @IsString()
  receiptData?: string;
}