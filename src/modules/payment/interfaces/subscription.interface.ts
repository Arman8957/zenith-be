import { SubscriptionPlan, SubscriptionStatus, PaymentProvider } from '@prisma/client';
import { FEATURE_ACCESS } from 'src/common/constants/feature-access.constants';


export interface SubscriptionStatusResponse {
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



export interface ISubscription {
  id: string;
  userId: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  provider: PaymentProvider | null;
  startedAt: Date;
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
  trialEndsAt: Date | null;
  cancelledAt: Date | null;
  expiresAt: Date | null;
  autoRenew: boolean;
  priceAmount: number | null;
  priceCurrency: string | null;
}

export interface ISubscriptionWithFeatures extends ISubscription {
  features: {
    maxRestrictedApps: number;
    maxTasks: number;
    hasCustomTasks: boolean;
    hasAdvancedAnalytics: boolean;
    hasBreathingLibrary: boolean;
    hasAdFree: boolean;
  };
}

export interface IProductInfo {
  productId: string;
  plan: SubscriptionPlan;
  platformProductId: string;
  name: string;
  description: string;
  price: {
    amount: number;
    currency: string;
    formatted: string;
  };
  billingPeriod?: string;
  trialDays: number;
  discountPercent?: number;
  savingsText?: string;
  features: string[];
}