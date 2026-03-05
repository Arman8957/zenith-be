// ══════════════════════════════════════════════════════════════
// ULTIMATE FIXED PAYMENT SERVICE - ALL ERRORS RESOLVED
// ══════════════════════════════════════════════════════════════
// File: src/modules/payment/payment.service.ts

import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { google } from 'googleapis';
import * as iap from 'node-apple-receipt-verify';
import { 
  SubscriptionPlan, 
  SubscriptionStatus, 
  PaymentProvider, 
  TransactionType, 
  TransactionStatus,
  Subscription 
} from '@prisma/client';
import { VerifyPurchaseDto } from './dto/verify-purchase.dto';
import { RestorePurchaseDto } from './dto/restore-purchase.dto';
import { CancelSubscriptionDto } from './dto/cancel-subscription.dto';
import { ApplyPromoDto } from './dto/apply-promo.dto';
import { FEATURE_ACCESS } from '../../common/constants/feature-access.constants';
import { DateHelper } from '../../common/helpers/date.helper';



// Define return types to fix type inference issues
interface SubscriptionStatusResponse {
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  isTrialActive: boolean;
  trialEndsAt?: Date | null;
  currentPeriodStart?: Date | null;
  currentPeriodEnd?: Date | null;
  autoRenew?: boolean;
  provider?: PaymentProvider | null;
  features: typeof FEATURE_ACCESS.PREMIUM | typeof FEATURE_ACCESS.FREE;
  freemiumLimits: {
    restrictedAppsUsed: number;
    restrictedAppsMax: number;
    tasksCreated: number;
    tasksMax: number;
  };
}

@Injectable()
export class PaymentService {
  private androidPublisher: any;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    this.initializeGooglePlayBilling();
    this.initializeAppleVerification();
  }

   private initializeAppleVerification() {
    iap.config({
      secret: this.configService.get('APPLE_SHARED_SECRET'),
      environment: ['production', 'sandbox'],
      excludeOldTransactions: true,
    });
  }

  private async verifyAppleReceipt(receiptData: string) {
    try {
      const receipt = await iap.validate({
        receipt: receiptData,
        device: 'ios',
      });

      if (receipt.status !== 0) {
        return {
          verified: false,
          error: `Receipt validation failed with status: ${receipt.status}`,
        };
      }

      const latestReceipt = receipt.latest_receipt_info?.[0];
      
      if (!latestReceipt) {
        return {
          verified: false,
          error: 'No subscription found in receipt',
        };
      }

      return {
        verified: true,
        subscription: {
          startDate: new Date(parseInt(latestReceipt.purchase_date_ms)),
          expiryDate: new Date(parseInt(latestReceipt.expires_date_ms)),
          autoRenewing: receipt.auto_renew_status === '1',
          productId: latestReceipt.product_id,
          transactionId: latestReceipt.transaction_id,
          originalTransactionId: latestReceipt.original_transaction_id,
        },
      };
    } catch (error: any) {
      console.error('Apple receipt verification error:', error);
      return {
        verified: false,
        error: error.message,
      };
    }
  }

  // ══════════════════════════════════════════════════════════════
  // GOOGLE PLAY BILLING
  // ══════════════════════════════════════════════════════════════

  private async initializeGooglePlayBilling() {
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: this.configService.get('GOOGLE_PLAY_SERVICE_ACCOUNT_EMAIL'),
        private_key: this.configService.get('GOOGLE_PLAY_PRIVATE_KEY')?.replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/androidpublisher'],
    });

    this.androidPublisher = google.androidpublisher({
      version: 'v3',
      auth,
    });
  }

  private async verifyGooglePlayPurchase(
    packageName: string,
    productId: string,
    purchaseToken: string,
  ) {
    try {
      const response = await this.androidPublisher.purchases.subscriptions.get({
        packageName,
        subscriptionId: productId,
        token: purchaseToken,
      });

      const data = response.data;

      return {
        verified: true,
        subscription: {
          startDate: new Date(parseInt(data.startTimeMillis)),
          expiryDate: new Date(parseInt(data.expiryTimeMillis)),
          autoRenewing: data.autoRenewing,
          productId: productId,
          orderId: data.orderId,
          paymentState: data.paymentState,
        },
      };
    } catch (error: any) {
      console.error('Google Play verification error:', error);
      return {
        verified: false,
        error: error.message,
      };
    }
  }

  // ══════════════════════════════════════════════════════════════
  // APPLE APP STORE
  // ══════════════════════════════════════════════════════════════

  // private initializeAppleVerification() {
  //   appleReceiptVerify.config({
  //     secret: this.configService.get('APPLE_SHARED_SECRET'),
  //     environment: ['production', 'sandbox'],
  //     excludeOldTransactions: true,
  //   });
  // }

  // private async verifyAppleReceipt(receiptData: string) {
  //   try {
  //     const receipt = await appleReceiptVerify.validate({
  //       receipt: receiptData,
  //       device: 'ios',
  //     });

  //     if (receipt.status !== 0) {
  //       return {
  //         verified: false,
  //         error: `Receipt validation failed with status: ${receipt.status}`,
  //       };
  //     }

  //     const latestReceipt = receipt.latest_receipt_info?.[0];
      
  //     if (!latestReceipt) {
  //       return {
  //         verified: false,
  //         error: 'No subscription found in receipt',
  //       };
  //     }

  //     return {
  //       verified: true,
  //       subscription: {
  //         startDate: new Date(parseInt(latestReceipt.purchase_date_ms)),
  //         expiryDate: new Date(parseInt(latestReceipt.expires_date_ms)),
  //         autoRenewing: receipt.auto_renew_status === '1',
  //         productId: latestReceipt.product_id,
  //         transactionId: latestReceipt.transaction_id,
  //         originalTransactionId: latestReceipt.original_transaction_id,
  //       },
  //     };
  //   } catch (error: any) {
  //     console.error('Apple receipt verification error:', error);
  //     return {
  //       verified: false,
  //       error: error.message,
  //     };
  //   }
  // }

  // ══════════════════════════════════════════════════════════════
  // MAIN PURCHASE VERIFICATION
  // ══════════════════════════════════════════════════════════════

  async verifyPurchase(userId: string, verifyDto: VerifyPurchaseDto) {
    let verificationResult: any;

    if (verifyDto.platform === PaymentProvider.GOOGLE_PLAY) {
      verificationResult = await this.verifyGooglePlayPurchase(
        verifyDto.packageName!,
        verifyDto.productId,
        verifyDto.purchaseToken!,
      );
    } else if (verifyDto.platform === PaymentProvider.APPLE_APPSTORE) {
      verificationResult = await this.verifyAppleReceipt(verifyDto.receiptData!);
    } else {
      throw new BadRequestException('Unsupported payment provider');
    }

    if (!verificationResult.verified) {
      throw new BadRequestException(`Purchase verification failed: ${verificationResult.error}`);
    }

    const plan = this.mapProductIdToPlan(verifyDto.productId);

    const result = await this.prisma.$transaction(async (tx) => {
      let subscription = await tx.subscription.findUnique({
        where: { userId },
      });

      const now = new Date();
      const expiryDate = verificationResult.subscription.expiryDate;

      if (subscription) {
        subscription = await tx.subscription.update({
          where: { userId },
          data: {
            plan,
            status: SubscriptionStatus.ACTIVE,
            provider: verifyDto.platform,
            currentPeriodStart: verificationResult.subscription.startDate,
            currentPeriodEnd: expiryDate,
            expiresAt: expiryDate,
            autoRenew: verificationResult.subscription.autoRenewing,
            priceAmount: this.getPriceForPlan(plan),
            priceCurrency: 'USD',
            googlePlaySubId: verifyDto.platform === PaymentProvider.GOOGLE_PLAY 
              ? verifyDto.purchaseToken 
              : subscription.googlePlaySubId,
            googlePlayOrderId: verifyDto.platform === PaymentProvider.GOOGLE_PLAY
              ? verifyDto.orderId
              : subscription.googlePlayOrderId,
            appleSubId: verifyDto.platform === PaymentProvider.APPLE_APPSTORE
              ? verificationResult.subscription.originalTransactionId
              : subscription.appleSubId,
            appleTransactionId: verifyDto.platform === PaymentProvider.APPLE_APPSTORE
              ? verificationResult.subscription.transactionId
              : subscription.appleTransactionId,
            lastReceiptData: verifyDto.receiptData || subscription.lastReceiptData,
            lastVerifiedAt: now,
            metadata: verificationResult as any,
          },
        });
      } else {
        subscription = await tx.subscription.create({
          data: {
            userId,
            plan,
            status: SubscriptionStatus.ACTIVE,
            provider: verifyDto.platform,
            startedAt: now,
            currentPeriodStart: verificationResult.subscription.startDate,
            currentPeriodEnd: expiryDate,
            expiresAt: expiryDate,
            trialEndsAt: null,
            autoRenew: verificationResult.subscription.autoRenewing,
            priceAmount: this.getPriceForPlan(plan),
            priceCurrency: 'USD',
            googlePlaySubId: verifyDto.platform === PaymentProvider.GOOGLE_PLAY 
              ? verifyDto.purchaseToken 
              : null,
            googlePlayOrderId: verifyDto.platform === PaymentProvider.GOOGLE_PLAY
              ? verifyDto.orderId
              : null,
            appleSubId: verifyDto.platform === PaymentProvider.APPLE_APPSTORE
              ? verificationResult.subscription.originalTransactionId
              : null,
            appleTransactionId: verifyDto.platform === PaymentProvider.APPLE_APPSTORE
              ? verificationResult.subscription.transactionId
              : null,
            lastReceiptData: verifyDto.receiptData,
            lastVerifiedAt: now,
            metadata: verificationResult as any,
          },
        });
      }

      const transaction = await tx.transaction.create({
        data: {
          userId,
          subscriptionId: subscription.id,
          type: TransactionType.SUBSCRIPTION,
          status: TransactionStatus.COMPLETED,
          provider: verifyDto.platform,
          amount: this.getPriceForPlan(plan),
          currency: 'USD',
          productId: verifyDto.productId,
          productName: this.getProductName(plan),
          googlePlayOrderId: verifyDto.orderId,
          googlePlayPurchaseToken: verifyDto.purchaseToken,
          appleTransactionId: verificationResult.subscription?.transactionId,
          appleOriginalTransactionId: verificationResult.subscription?.originalTransactionId,
          receiptData: verifyDto.receiptData,
          verifiedAt: now,
          verificationResponse: verificationResult as any,
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          isPremium: true,
          premiumUntil: expiryDate,
        },
      });

      await tx.freemiumUsage.upsert({
        where: { userId },
        create: {
          userId,
          ...FEATURE_ACCESS.PREMIUM,
        },
        update: FEATURE_ACCESS.PREMIUM,
      });

      return { subscription, transaction };
    });

    return {
      verified: true,
      subscription: result.subscription,
      transaction: result.transaction,
      features: FEATURE_ACCESS.PREMIUM,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // RESTORE PURCHASES
  // ══════════════════════════════════════════════════════════════

  async restorePurchases(userId: string, restoreDto: RestorePurchaseDto) {
    if (restoreDto.platform === PaymentProvider.GOOGLE_PLAY) {
      return this.restoreGooglePlayPurchases(userId, restoreDto.purchases!);
    } else if (restoreDto.platform === PaymentProvider.APPLE_APPSTORE) {
      return this.restoreApplePurchases(userId, restoreDto.receiptData!);
    }

    throw new BadRequestException('Unsupported platform');
  }

  private async restoreGooglePlayPurchases(userId: string, purchases: any[]) {
    let restoredSubscription: Subscription | null = null;

    for (const purchase of purchases) {
      const verifyDto: VerifyPurchaseDto = {
        platform: PaymentProvider.GOOGLE_PLAY,
        productId: purchase.productId,
        purchaseToken: purchase.purchaseToken,
        orderId: purchase.orderId,
        packageName: this.configService.get('GOOGLE_PLAY_PACKAGE_NAME'),
      };

      try {
        const result = await this.verifyPurchase(userId, verifyDto);
        if (result.verified) {
          restoredSubscription = result.subscription;
        }
      } catch (error) {
        console.error('Failed to restore purchase:', error);
      }
    }

    if (restoredSubscription) {
      return {
        restored: true,
        subscription: restoredSubscription,
        message: 'Your subscription has been restored!',
      };
    }

    throw new NotFoundException('No valid purchases found to restore');
  }

  private async restoreApplePurchases(userId: string, receiptData: string) {
    const verifyDto: VerifyPurchaseDto = {
      platform: PaymentProvider.APPLE_APPSTORE,
      productId: 'unknown',
      receiptData,
    };

    const result = await this.verifyPurchase(userId, verifyDto);

    if (result.verified) {
      return {
        restored: true,
        subscription: result.subscription,
        message: 'Your subscription has been restored!',
      };
    }

    throw new NotFoundException('No valid purchases found to restore');
  }

  // ══════════════════════════════════════════════════════════════
  // SUBSCRIPTION MANAGEMENT - FIXED TYPE INFERENCE
  // ══════════════════════════════════════════════════════════════

  async getSubscriptionStatus(userId: string): Promise<SubscriptionStatusResponse> {
    const subscription = await this.prisma.subscription.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            freemiumUsage: true,
          },
        },
      },
    });

    const freemiumLimits = await this.getFreemiumLimits(userId);

    if (!subscription) {
      return {
        userId,
        plan: SubscriptionPlan.FREE,
        status: SubscriptionStatus.ACTIVE,
        isTrialActive: false,
        features: FEATURE_ACCESS.FREE,
        freemiumLimits,
      };
    }

    const isTrialActive = subscription.trialEndsAt 
      ? new Date() < subscription.trialEndsAt 
      : false;

    const isPremiumPlan = 
      subscription.status === SubscriptionStatus.ACTIVE &&
      (subscription.plan === SubscriptionPlan.PREMIUM_MONTHLY ||
       subscription.plan === SubscriptionPlan.PREMIUM_ANNUAL ||
       subscription.plan === SubscriptionPlan.LIFETIME);

    const features = isPremiumPlan ? FEATURE_ACCESS.PREMIUM : FEATURE_ACCESS.FREE;

    return {
      userId: subscription.userId,
      plan: subscription.plan,
      status: subscription.status,
      isTrialActive,
      trialEndsAt: subscription.trialEndsAt,
      currentPeriodStart: subscription.currentPeriodStart,
      currentPeriodEnd: subscription.currentPeriodEnd,
      autoRenew: subscription.autoRenew,
      provider: subscription.provider,
      features,
      freemiumLimits,
    };
  }

  async getAvailableProducts(platform: 'android' | 'ios', userId?: string) {
    const products = await this.prisma.subscriptionProduct.findMany({
      where: {
        isActive: true,
        ...(platform === 'android' 
          ? { googlePlayProductId: { not: null } }
          : { appleProductId: { not: null } }
        ),
      },
      orderBy: {
        priceAmount: 'asc',
      },
    });

    let currentStatus: SubscriptionStatusResponse | null = null;
    if (userId) {
      currentStatus = await this.getSubscriptionStatus(userId);
    }

    return {
      products: products.map(p => ({
        productId: p.productId,
        plan: p.plan,
        platformProductId: platform === 'android' 
          ? p.googlePlayProductId 
          : p.appleProductId,
        name: p.name,
        description: p.description,
        price: {
          amount: Number(p.priceAmount),
          currency: p.priceCurrency,
          formatted: this.formatPrice(Number(p.priceAmount), p.priceCurrency),
        },
        billingPeriod: p.billingPeriod,
        discountPercent: p.discountPercent,
        savingsText: p.savingsText,
        trialDays: p.trialDays,
        features: p.features as string[],
      })),
      currentPlan: currentStatus?.plan || SubscriptionPlan.FREE,
      hasActiveTrial: currentStatus?.isTrialActive || false,
      trialEndsAt: currentStatus?.trialEndsAt || null,
    };
  }

  async cancelSubscription(userId: string, cancelDto: CancelSubscriptionDto) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription) {
      throw new NotFoundException('No active subscription found');
    }

    if (subscription.status !== SubscriptionStatus.ACTIVE) {
      throw new BadRequestException('Subscription is not active');
    }

    const existingMetadata = subscription.metadata as any || {};
    const updatedSubscription = await this.prisma.subscription.update({
      where: { userId },
      data: {
        status: SubscriptionStatus.CANCELLED,
        cancelledAt: new Date(),
        autoRenew: false,
        cancellationReason: cancelDto.reason,
        metadata: {
          ...existingMetadata,
          cancellationFeedback: cancelDto.feedback,
        } as any,
      },
    });

    const retentionOffer = this.generateRetentionOffer(cancelDto.reason);

    return {
      cancelled: true,
      subscription: {
        status: updatedSubscription.status,
        cancelledAt: updatedSubscription.cancelledAt,
        expiresAt: updatedSubscription.expiresAt,
        retentionOffer,
      },
      message: updatedSubscription.expiresAt 
        ? `You'll continue to have Premium access until ${DateHelper.formatDate(updatedSubscription.expiresAt, 'MMMM D, YYYY')}`
        : 'Subscription cancelled',
    };
  }

  async reactivateSubscription(userId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription) {
      throw new NotFoundException('No subscription found');
    }

    if (subscription.status !== SubscriptionStatus.CANCELLED) {
      throw new BadRequestException('Subscription is not cancelled');
    }

    const updated = await this.prisma.subscription.update({
      where: { userId },
      data: {
        status: SubscriptionStatus.ACTIVE,
        autoRenew: true,
        cancelledAt: null,
      },
    });

    return {
      subscription: updated,
      message: 'Subscription reactivated successfully',
    };
  }

  // ══════════════════════════════════════════════════════════════
  // PROMO CODES
  // ══════════════════════════════════════════════════════════════

  async applyPromoCode(userId: string, applyDto: ApplyPromoDto) {
    const promoCode = await this.prisma.promoCode.findUnique({
      where: { code: applyDto.code.toUpperCase() },
    });

    if (!promoCode) {
      throw new NotFoundException('Invalid promo code');
    }

    if (!promoCode.isActive) {
      throw new BadRequestException('Promo code is no longer active');
    }

    const now = new Date();
    if (promoCode.validFrom > now) {
      throw new BadRequestException('Promo code is not yet valid');
    }
    if (promoCode.validUntil && promoCode.validUntil < now) {
      throw new BadRequestException('Promo code has expired');
    }

    if (promoCode.maxUses && promoCode.usedCount >= promoCode.maxUses) {
      throw new BadRequestException('Promo code has reached maximum uses');
    }

    const existingRedemption = await this.prisma.promoCodeRedemption.findUnique({
      where: {
        userId_promoCodeId: {
          userId,
          promoCodeId: promoCode.id,
        },
      },
    });

    if (existingRedemption) {
      throw new BadRequestException('You have already used this promo code');
    }

    const discount = this.calculateDiscount(promoCode);

    return {
      valid: true,
      discount: {
        type: promoCode.discountType,
        value: Number(promoCode.discountValue),
        description: this.getDiscountDescription(promoCode),
      },
      finalPrice: discount,
      applicableTo: promoCode.applicablePlans,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // TRANSACTION HISTORY
  // ══════════════════════════════════════════════════════════════

  async getTransactions(userId: string, limit: number = 20, offset: number = 0) {
    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      this.prisma.transaction.count({
        where: { userId },
      }),
    ]);

    return {
      transactions: transactions.map(t => ({
        id: t.id,
        type: t.type,
        status: t.status,
        amount: Number(t.amount),
        currency: t.currency,
        productName: t.productName,
        provider: t.provider,
        orderId: t.googlePlayOrderId || t.appleTransactionId,
        createdAt: t.createdAt,
      })),
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  }

  // ══════════════════════════════════════════════════════════════
  // HELPER METHODS
  // ══════════════════════════════════════════════════════════════

  private mapProductIdToPlan(productId: string): SubscriptionPlan {
    const mapping: Record<string, SubscriptionPlan> = {
      'zenith_premium_monthly': SubscriptionPlan.PREMIUM_MONTHLY,
      'com.zenith.premium.monthly': SubscriptionPlan.PREMIUM_MONTHLY,
      'zenith_premium_annual': SubscriptionPlan.PREMIUM_ANNUAL,
      'com.zenith.premium.annual': SubscriptionPlan.PREMIUM_ANNUAL,
      'zenith_premium_lifetime': SubscriptionPlan.LIFETIME,
      'com.zenith.premium.lifetime': SubscriptionPlan.LIFETIME,
    };

    return mapping[productId] || SubscriptionPlan.FREE;
  }

  private getPriceForPlan(plan: SubscriptionPlan): number {
    const prices: Record<SubscriptionPlan, number> = {
      [SubscriptionPlan.FREE]: 0,
      [SubscriptionPlan.PREMIUM_MONTHLY]: 4.99,
      [SubscriptionPlan.PREMIUM_ANNUAL]: 47.99,
      [SubscriptionPlan.LIFETIME]: 99.99,
    };

    return prices[plan] || 0;
  }

  private getProductName(plan: SubscriptionPlan): string {
    const names: Record<SubscriptionPlan, string> = {
      [SubscriptionPlan.FREE]: 'Free Plan',
      [SubscriptionPlan.PREMIUM_MONTHLY]: 'Premium Monthly',
      [SubscriptionPlan.PREMIUM_ANNUAL]: 'Premium Annual',
      [SubscriptionPlan.LIFETIME]: 'Lifetime Access',
    };

    return names[plan] || 'Unknown';
  }

  private formatPrice(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  }

  private async getFreemiumLimits(userId: string) {
    const [restrictedAppsCount, tasksCount] = await Promise.all([
      this.prisma.restrictedApp.count({
        where: { userId, isEnabled: true },
      }),
      this.prisma.userTask.count({
        where: { userId },
      }),
    ]);

    const freemiumUsage = await this.prisma.freemiumUsage.findUnique({
      where: { userId },
    });

    return {
      restrictedAppsUsed: restrictedAppsCount,
      restrictedAppsMax: freemiumUsage?.maxRestrictedApps || 3,
      tasksCreated: tasksCount,
      tasksMax: freemiumUsage?.maxTasks || 50,
    };
  }

  private generateRetentionOffer(reason: string) {
    const offers: Record<string, any> = {
      TOO_EXPENSIVE: {
        available: true,
        offerType: '50_PERCENT_OFF',
        description: 'Get 50% off for the next 3 months',
        promoCode: 'COMEBACK50',
      },
      NOT_USING_ENOUGH: {
        available: true,
        offerType: 'PAUSE_SUBSCRIPTION',
        description: 'Pause your subscription for up to 3 months',
      },
    };

    return offers[reason] || { available: false };
  }

  private calculateDiscount(promoCode: any) {
    const basePrice = 4.99;

    if (promoCode.discountType === 'PERCENTAGE') {
      const discountAmount = basePrice * (Number(promoCode.discountValue) / 100);
      return {
        original: basePrice,
        discounted: basePrice - discountAmount,
        currency: 'USD',
        savings: discountAmount,
      };
    }

    if (promoCode.discountType === 'FIXED_AMOUNT') {
      return {
        original: basePrice,
        discounted: basePrice - Number(promoCode.discountValue),
        currency: 'USD',
        savings: Number(promoCode.discountValue),
      };
    }

    return {
      original: basePrice,
      discounted: basePrice,
      currency: 'USD',
      savings: 0,
    };
  }

  private getDiscountDescription(promoCode: any): string {
    if (promoCode.discountType === 'PERCENTAGE') {
      return `${promoCode.discountValue}% off`;
    }
    if (promoCode.discountType === 'FIXED_AMOUNT') {
      return `$${promoCode.discountValue} off`;
    }
    if (promoCode.discountType === 'FREE_TRIAL') {
      return `${promoCode.discountValue} days free trial`;
    }
    return 'Discount applied';
  }
}