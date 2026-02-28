

// import { SubscriptionPlan, SubscriptionStatus, PaymentProvider } from '@prisma/client';
// import { FEATURE_ACCESS } from '../../../common/constants/feature-access.constants';

// // FIX: Export SubscriptionStatusResponse interface
// export interface SubscriptionStatusResponse {
//   userId: string;
//   plan: SubscriptionPlan;
//   status: SubscriptionStatus;
//   isTrialActive: boolean;
//   trialEndsAt?: Date | null;
//   currentPeriodStart?: Date | null;
//   currentPeriodEnd?: Date | null;
//   autoRenew?: boolean;
//   provider?: PaymentProvider | null;
//   features: typeof FEATURE_ACCESS.PREMIUM | typeof FEATURE_ACCESS.FREE;
//   freemiumLimits: {
//     restrictedAppsUsed: number;
//     restrictedAppsMax: number;
//     tasksCreated: number;
//     tasksMax: number;
//   };
// }

// export interface ISubscription {
//   id: string;
//   userId: string;
//   plan: SubscriptionPlan;
//   status: SubscriptionStatus;
//   provider: PaymentProvider | null;
//   startedAt: Date;
//   currentPeriodStart: Date | null;
//   currentPeriodEnd: Date | null;
//   trialEndsAt: Date | null;
//   cancelledAt: Date | null;
//   expiresAt: Date | null;
//   autoRenew: boolean;
//   priceAmount: number | null;
//   priceCurrency: string | null;
// }

// export interface IProductInfo {
//   productId: string;
//   plan: SubscriptionPlan;
//   platformProductId: string | null;
//   name: string;
//   description: string | null;
//   price: {
//     amount: number;
//     currency: string;
//     formatted: string;
//   };
//   billingPeriod?: string | null;
//   trialDays: number;
//   discountPercent?: number | null;
//   savingsText?: string | null;
//   features: string[];
// }

// export interface IVerificationResult {
//   verified: boolean;
//   subscription?: {
//     startDate: Date;
//     expiryDate: Date;
//     autoRenewing: boolean;
//     productId: string;
//     orderId?: string;
//     transactionId?: string;
//   };
//   error?: string;
// }