// ══════════════════════════════════════════════════════════════
// APPLE APP STORE SERVICE
// ══════════════════════════════════════════════════════════════
// File: src/modules/payment/apple-store.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as https from 'https';

const appleReceiptVerify = require('node-app-store-receipt-verify');

export interface AppleReceipt {
  status: number;
  environment: string;
  receipt: any;
  latest_receipt_info?: any[];
  latest_receipt?: string;
  pending_renewal_info?: any[];
  auto_renew_status?: string;
}

export interface AppleSubscriptionInfo {
  product_id: string;
  transaction_id: string;
  original_transaction_id: string;
  purchase_date_ms: string;
  expires_date_ms: string;
  is_trial_period: string;
  is_in_intro_offer_period: string;
  auto_renew_status: string;
  cancellation_date_ms?: string;
}

@Injectable()
export class AppleStoreService {
  private readonly logger = new Logger(AppleStoreService.name);
  private readonly PRODUCTION_URL = 'https://buy.itunes.apple.com/verifyReceipt';
  private readonly SANDBOX_URL = 'https://sandbox.itunes.apple.com/verifyReceipt';

  constructor(private configService: ConfigService) {
    this.initializeAppleVerification();
  }

  // ══════════════════════════════════════════════════════════════
  // INITIALIZATION
  // ══════════════════════════════════════════════════════════════

  private initializeAppleVerification() {
    try {
      appleReceiptVerify.config({
        secret: this.configService.get('APPLE_SHARED_SECRET'),
        environment: ['production', 'sandbox'], // Try production first
        excludeOldTransactions: true,
        extended: true,
      });

      this.logger.log('✅ Apple App Store verification initialized successfully');
    } catch (error) {
      this.logger.error('❌ Failed to initialize Apple verification:', error);
      throw error;
    }
  }

  // ══════════════════════════════════════════════════════════════
  // VERIFY RECEIPT
  // ══════════════════════════════════════════════════════════════

  async verifyReceipt(receiptData: string): Promise<{
    verified: boolean;
    subscription?: AppleSubscriptionInfo;
    receipt?: AppleReceipt;
    error?: string;
  }> {
    try {
      this.logger.log('Verifying Apple receipt...');

      const receipt: AppleReceipt = await appleReceiptVerify.validate({
        receipt: receiptData,
        device: 'ios',
      });

      // Check status code
      // 0 = Success
      // 21000 = App Store could not read JSON
      // 21002 = Receipt data malformed
      // 21003 = Receipt not authenticated
      // 21004 = Shared secret doesn't match
      // 21005 = Receipt server unavailable
      // 21006 = Receipt valid but subscription expired
      // 21007 = Receipt from sandbox (use sandbox URL)
      // 21008 = Receipt from production (use production URL)
      // 21010 = Account not found

      if (receipt.status !== 0) {
        const errorMessage = this.getStatusErrorMessage(receipt.status);
        this.logger.error(`❌ Receipt verification failed: ${errorMessage}`);

        // If sandbox receipt sent to production, retry with sandbox
        if (receipt.status === 21007) {
          return this.verifyReceiptWithEnvironment(receiptData, 'sandbox');
        }

        // If production receipt sent to sandbox, retry with production
        if (receipt.status === 21008) {
          return this.verifyReceiptWithEnvironment(receiptData, 'production');
        }

        return {
          verified: false,
          error: errorMessage,
        };
      }

      // Get latest subscription info
      const latestReceipt = receipt.latest_receipt_info?.[0];

      if (!latestReceipt) {
        return {
          verified: false,
          error: 'No subscription found in receipt',
        };
      }

      // Check if subscription is still active
      const expiryDate = new Date(parseInt(latestReceipt.expires_date_ms));
      const now = new Date();

      if (expiryDate < now && latestReceipt.cancellation_date_ms) {
        return {
          verified: false,
          error: 'Subscription has expired or been cancelled',
        };
      }

      const subscriptionInfo: AppleSubscriptionInfo = {
        product_id: latestReceipt.product_id,
        transaction_id: latestReceipt.transaction_id,
        original_transaction_id: latestReceipt.original_transaction_id,
        purchase_date_ms: latestReceipt.purchase_date_ms,
        expires_date_ms: latestReceipt.expires_date_ms,
        is_trial_period: latestReceipt.is_trial_period || 'false',
        is_in_intro_offer_period: latestReceipt.is_in_intro_offer_period || 'false',
        auto_renew_status: receipt.auto_renew_status || '1',
        cancellation_date_ms: latestReceipt.cancellation_date_ms,
      };

      this.logger.log(`✅ Successfully verified Apple receipt: ${subscriptionInfo.transaction_id}`);

      return {
        verified: true,
        subscription: subscriptionInfo,
        receipt,
      };
    } catch (error: any) {
      this.logger.error('❌ Apple receipt verification error:', error);

      return {
        verified: false,
        error: error.message || 'Verification failed',
      };
    }
  }

  // ══════════════════════════════════════════════════════════════
  // VERIFY WITH SPECIFIC ENVIRONMENT
  // ══════════════════════════════════════════════════════════════

  private async verifyReceiptWithEnvironment(
    receiptData: string,
    environment: 'production' | 'sandbox',
  ): Promise<{
    verified: boolean;
    subscription?: AppleSubscriptionInfo;
    receipt?: AppleReceipt;
    error?: string;
  }> {
    try {
      const url = environment === 'production' ? this.PRODUCTION_URL : this.SANDBOX_URL;

      const receipt = await this.makeVerificationRequest(url, receiptData);

      if (receipt.status !== 0) {
        return {
          verified: false,
          error: this.getStatusErrorMessage(receipt.status),
        };
      }

      const latestReceipt = receipt.latest_receipt_info?.[0];

      if (!latestReceipt) {
        return {
          verified: false,
          error: 'No subscription found in receipt',
        };
      }

      const subscriptionInfo: AppleSubscriptionInfo = {
        product_id: latestReceipt.product_id,
        transaction_id: latestReceipt.transaction_id,
        original_transaction_id: latestReceipt.original_transaction_id,
        purchase_date_ms: latestReceipt.purchase_date_ms,
        expires_date_ms: latestReceipt.expires_date_ms,
        is_trial_period: latestReceipt.is_trial_period || 'false',
        is_in_intro_offer_period: latestReceipt.is_in_intro_offer_period || 'false',
        auto_renew_status: receipt.auto_renew_status || '1',
        cancellation_date_ms: latestReceipt.cancellation_date_ms,
      };

      return {
        verified: true,
        subscription: subscriptionInfo,
        receipt,
      };
    } catch (error: any) {
      return {
        verified: false,
        error: error.message,
      };
    }
  }

  // ══════════════════════════════════════════════════════════════
  // MAKE VERIFICATION REQUEST
  // ══════════════════════════════════════════════════════════════

  private makeVerificationRequest(url: string, receiptData: string): Promise<AppleReceipt> {
    return new Promise((resolve, reject) => {
      const requestData = JSON.stringify({
        'receipt-data': receiptData,
        password: this.configService.get('APPLE_SHARED_SECRET'),
        'exclude-old-transactions': true,
      });

      const options = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': requestData.length,
        },
      };

      const req = https.request(url, options, (res) => {
        let data = '';

        res.on('data', (chunk) => {
          data += chunk;
        });

        res.on('end', () => {
          try {
            const receipt = JSON.parse(data);
            resolve(receipt);
          } catch (error) {
            reject(new Error('Failed to parse receipt response'));
          }
        });
      });

      req.on('error', (error) => {
        reject(error);
      });

      req.write(requestData);
      req.end();
    });
  }

  // ══════════════════════════════════════════════════════════════
  // GET SUBSCRIPTION STATUS
  // ══════════════════════════════════════════════════════════════

  async getSubscriptionStatus(
    originalTransactionId: string,
  ): Promise<{
    isActive: boolean;
    expiresAt?: Date;
    autoRenewing?: boolean;
    error?: string;
  }> {
    try {
      // Note: This requires App Store Server API, not receipt verification
      // For now, we'll return based on latest receipt verification
      // In production, implement App Store Server API v2

      this.logger.warn('getSubscriptionStatus requires App Store Server API implementation');

      return {
        isActive: false,
        error: 'Not implemented - use receipt verification',
      };
    } catch (error: any) {
      return {
        isActive: false,
        error: error.message,
      };
    }
  }

  // ══════════════════════════════════════════════════════════════
  // HELPER METHODS
  // ══════════════════════════════════════════════════════════════

  private getStatusErrorMessage(status: number): string {
    const statusMessages: Record<number, string> = {
      21000: 'The App Store could not read the JSON object you provided',
      21002: 'The data in the receipt-data property was malformed or missing',
      21003: 'The receipt could not be authenticated',
      21004: 'The shared secret you provided does not match the shared secret on file',
      21005: 'The receipt server is not currently available',
      21006: 'This receipt is valid but the subscription has expired',
      21007: 'This receipt is from the test environment (sandbox)',
      21008: 'This receipt is from the production environment',
      21009: 'Internal data access error',
      21010: 'The user account cannot be found or has been deleted',
    };

    return statusMessages[status] || `Unknown status code: ${status}`;
  }

  parseExpiryDate(expiresDateMs: string): Date {
    return new Date(parseInt(expiresDateMs));
  }

  parsePurchaseDate(purchaseDateMs: string): Date {
    return new Date(parseInt(purchaseDateMs));
  }

  isTrialPeriod(isTrialPeriod: string): boolean {
    return isTrialPeriod === 'true';
  }

  isIntroOfferPeriod(isInIntroOfferPeriod: string): boolean {
    return isInIntroOfferPeriod === 'true';
  }

  isAutoRenewing(autoRenewStatus: string): boolean {
    return autoRenewStatus === '1';
  }

  isCancelled(subscriptionInfo: AppleSubscriptionInfo): boolean {
    return !!subscriptionInfo.cancellation_date_ms;
  }

  isExpired(subscriptionInfo: AppleSubscriptionInfo): boolean {
    const expiryDate = this.parseExpiryDate(subscriptionInfo.expires_date_ms);
    return expiryDate < new Date();
  }

  // ══════════════════════════════════════════════════════════════
  // VALIDATE SERVER NOTIFICATION
  // ══════════════════════════════════════════════════════════════

  validateServerNotification(signedPayload: string): {
    valid: boolean;
    data?: any;
    error?: string;
  } {
    try {
      // Apple sends JWS (JSON Web Signature) signed payloads
      // For production, implement proper JWT verification
      // This is a simplified version

      const parts = signedPayload.split('.');
      if (parts.length !== 3) {
        return {
          valid: false,
          error: 'Invalid JWS format',
        };
      }

      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());

      return {
        valid: true,
        data: payload,
      };
    } catch (error: any) {
      return {
        valid: false,
        error: error.message,
      };
    }
  }

  // ══════════════════════════════════════════════════════════════
  // PARSE SERVER NOTIFICATION
  // ══════════════════════════════════════════════════════════════

  parseServerNotification(notification: any): {
    notificationType: string;
    subtype?: string;
    transactionInfo?: any;
    renewalInfo?: any;
  } {
    return {
      notificationType: notification.notificationType,
      subtype: notification.subtype,
      transactionInfo: notification.data?.signedTransactionInfo
        ? this.decodeJWS(notification.data.signedTransactionInfo)
        : undefined,
      renewalInfo: notification.data?.signedRenewalInfo
        ? this.decodeJWS(notification.data.signedRenewalInfo)
        : undefined,
    };
  }

  private decodeJWS(jws: string): any {
    try {
      const parts = jws.split('.');
      if (parts.length !== 3) {
        return null;
      }

      return JSON.parse(Buffer.from(parts[1], 'base64').toString());
    } catch (error) {
      return null;
    }
  }
}