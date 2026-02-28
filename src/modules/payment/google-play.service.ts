
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { google } from 'googleapis';

export interface GooglePlayPurchase {
  kind: string;
  purchaseTimeMillis: string;
  purchaseState: number;
  consumptionState: number;
  developerPayload: string;
  orderId: string;
  purchaseType?: number;
  acknowledgementState?: number;
  startTimeMillis: string;
  expiryTimeMillis: string;
  autoRenewing: boolean;
  priceCurrencyCode: string;
  priceAmountMicros: string;
  countryCode: string;
  paymentState?: number;
  cancelReason?: number;
  userCancellationTimeMillis?: string;
}

@Injectable()
export class GooglePlayService {
  private readonly logger = new Logger(GooglePlayService.name);
  private androidPublisher: any;

  constructor(private configService: ConfigService) {
    this.initializeGooglePlayBilling();
  }

  // ══════════════════════════════════════════════════════════════
  // INITIALIZATION
  // ══════════════════════════════════════════════════════════════

  private async initializeGooglePlayBilling() {
    try {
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

      this.logger.log('✅ Google Play Billing initialized successfully');
    } catch (error) {
      this.logger.error('❌ Failed to initialize Google Play Billing:', error);
      throw error;
    }
  }

  // ══════════════════════════════════════════════════════════════
  // VERIFY SUBSCRIPTION PURCHASE
  // ══════════════════════════════════════════════════════════════

  async verifySubscription(
    packageName: string,
    subscriptionId: string,
    purchaseToken: string,
  ): Promise<{
    verified: boolean;
    data?: GooglePlayPurchase;
    error?: string;
  }> {
    try {
      this.logger.log(`Verifying subscription: ${subscriptionId} for package: ${packageName}`);

      const response = await this.androidPublisher.purchases.subscriptions.get({
        packageName,
        subscriptionId,
        token: purchaseToken,
      });

      const purchase: GooglePlayPurchase = response.data;

      // Validate purchase state
      // purchaseState: 0 = Purchased, 1 = Canceled, 2 = Pending
      if (purchase.purchaseState !== 0) {
        return {
          verified: false,
          error: `Invalid purchase state: ${purchase.purchaseState}`,
        };
      }

      // Check if subscription is expired
      const expiryTime = parseInt(purchase.expiryTimeMillis);
      const now = Date.now();

      if (expiryTime < now) {
        return {
          verified: false,
          error: 'Subscription has expired',
        };
      }

      // Check acknowledgement state
      // acknowledgementState: 0 = Yet to be acknowledged, 1 = Acknowledged
      if (purchase.acknowledgementState === 0) {
        // Acknowledge the purchase
        await this.acknowledgePurchase(packageName, subscriptionId, purchaseToken);
        this.logger.log(`✅ Acknowledged purchase: ${purchase.orderId}`);
      }

      this.logger.log(`✅ Successfully verified subscription: ${purchase.orderId}`);

      return {
        verified: true,
        data: purchase,
      };
    } catch (error: any) {
      this.logger.error('❌ Google Play verification error:', error);

      // Handle specific error codes
      if (error.code === 400) {
        return {
          verified: false,
          error: 'Invalid purchase token',
        };
      }

      if (error.code === 410) {
        return {
          verified: false,
          error: 'Subscription expired or not found',
        };
      }

      return {
        verified: false,
        error: error.message || 'Verification failed',
      };
    }
  }

  // ══════════════════════════════════════════════════════════════
  // VERIFY ONE-TIME PURCHASE (for Lifetime)
  // ══════════════════════════════════════════════════════════════

  async verifyProduct(
    packageName: string,
    productId: string,
    purchaseToken: string,
  ): Promise<{
    verified: boolean;
    data?: any;
    error?: string;
  }> {
    try {
      this.logger.log(`Verifying product: ${productId} for package: ${packageName}`);

      const response = await this.androidPublisher.purchases.products.get({
        packageName,
        productId,
        token: purchaseToken,
      });

      const purchase = response.data;

      // Validate purchase state
      // purchaseState: 0 = Purchased, 1 = Canceled
      if (purchase.purchaseState !== 0) {
        return {
          verified: false,
          error: `Invalid purchase state: ${purchase.purchaseState}`,
        };
      }

      // consumptionState: 0 = Yet to be consumed, 1 = Consumed
      // For non-consumable (lifetime), we don't consume

      // Acknowledge if needed
      if (purchase.acknowledgementState === 0) {
        await this.acknowledgeProduct(packageName, productId, purchaseToken);
        this.logger.log(`✅ Acknowledged product purchase: ${purchase.orderId}`);
      }

      this.logger.log(`✅ Successfully verified product: ${purchase.orderId}`);

      return {
        verified: true,
        data: purchase,
      };
    } catch (error: any) {
      this.logger.error('❌ Google Play product verification error:', error);

      return {
        verified: false,
        error: error.message || 'Verification failed',
      };
    }
  }

  // ══════════════════════════════════════════════════════════════
  // ACKNOWLEDGE PURCHASE
  // ══════════════════════════════════════════════════════════════

  private async acknowledgePurchase(
    packageName: string,
    subscriptionId: string,
    purchaseToken: string,
  ): Promise<void> {
    try {
      await this.androidPublisher.purchases.subscriptions.acknowledge({
        packageName,
        subscriptionId,
        token: purchaseToken,
      });
    } catch (error) {
      this.logger.error('Failed to acknowledge subscription:', error);
      // Don't throw - acknowledgement failure shouldn't block verification
    }
  }

  private async acknowledgeProduct(
    packageName: string,
    productId: string,
    purchaseToken: string,
  ): Promise<void> {
    try {
      await this.androidPublisher.purchases.products.acknowledge({
        packageName,
        productId,
        token: purchaseToken,
      });
    } catch (error) {
      this.logger.error('Failed to acknowledge product:', error);
    }
  }

  // ══════════════════════════════════════════════════════════════
  // CANCEL SUBSCRIPTION
  // ══════════════════════════════════════════════════════════════

  async cancelSubscription(
    packageName: string,
    subscriptionId: string,
    purchaseToken: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await this.androidPublisher.purchases.subscriptions.cancel({
        packageName,
        subscriptionId,
        token: purchaseToken,
      });

      this.logger.log(`✅ Cancelled subscription: ${subscriptionId}`);

      return { success: true };
    } catch (error: any) {
      this.logger.error('Failed to cancel subscription:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // ══════════════════════════════════════════════════════════════
  // DEFER SUBSCRIPTION
  // ══════════════════════════════════════════════════════════════

  async deferSubscription(
    packageName: string,
    subscriptionId: string,
    purchaseToken: string,
    deferralInfo: {
      expectedExpiryTimeMillis: string;
      desiredExpiryTimeMillis: string;
    },
  ): Promise<{ success: boolean; newExpiryTime?: string; error?: string }> {
    try {
      const response = await this.androidPublisher.purchases.subscriptions.defer({
        packageName,
        subscriptionId,
        token: purchaseToken,
        requestBody: {
          deferralInfo,
        },
      });

      this.logger.log(`✅ Deferred subscription: ${subscriptionId}`);

      return {
        success: true,
        newExpiryTime: response.data.newExpiryTimeMillis,
      };
    } catch (error: any) {
      this.logger.error('Failed to defer subscription:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // ══════════════════════════════════════════════════════════════
  // REFUND SUBSCRIPTION
  // ══════════════════════════════════════════════════════════════

  async refundSubscription(
    packageName: string,
    subscriptionId: string,
    purchaseToken: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await this.androidPublisher.purchases.subscriptions.refund({
        packageName,
        subscriptionId,
        token: purchaseToken,
      });

      this.logger.log(`✅ Refunded subscription: ${subscriptionId}`);

      return { success: true };
    } catch (error: any) {
      this.logger.error('Failed to refund subscription:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // ══════════════════════════════════════════════════════════════
  // REVOKE SUBSCRIPTION (blocks access immediately)
  // ══════════════════════════════════════════════════════════════

  async revokeSubscription(
    packageName: string,
    subscriptionId: string,
    purchaseToken: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await this.androidPublisher.purchases.subscriptions.revoke({
        packageName,
        subscriptionId,
        token: purchaseToken,
      });

      this.logger.log(`✅ Revoked subscription: ${subscriptionId}`);

      return { success: true };
    } catch (error: any) {
      this.logger.error('Failed to revoke subscription:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  // ══════════════════════════════════════════════════════════════
  // HELPER METHODS
  // ══════════════════════════════════════════════════════════════

  parseExpiryTime(expiryTimeMillis: string): Date {
    return new Date(parseInt(expiryTimeMillis));
  }

  parseStartTime(startTimeMillis: string): Date {
    return new Date(parseInt(startTimeMillis));
  }

  isAutoRenewing(purchase: GooglePlayPurchase): boolean {
    return purchase.autoRenewing === true;
  }

  isInGracePeriod(purchase: GooglePlayPurchase): boolean {
    // paymentState: 0 = Payment pending, 1 = Payment received, 2 = Free trial, 3 = Pending deferred upgrade/downgrade
    return purchase.paymentState === 0;
  }

  getCancelReason(cancelReason?: number): string {
    const reasons: Record<number, string> = {
      0: 'User canceled',
      1: 'System canceled',
      2: 'Replaced with new subscription',
      3: 'Developer canceled',
    };

    return cancelReason !== undefined ? reasons[cancelReason] || 'Unknown' : 'Not cancelled';
  }

  getPriceInDollars(priceAmountMicros: string): number {
    return parseInt(priceAmountMicros) / 1000000;
  }
}


