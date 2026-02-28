import { SetMetadata } from '@nestjs/common';

export const PREMIUM_FEATURE_KEY = 'premiumFeature';

export interface PremiumFeatureOptions {
  feature: string;
  errorMessage?: string;
}

/**
 * Decorator to mark endpoints that require Premium subscription
 * Usage: @PremiumFeature({ feature: 'ADD_UNLIMITED_APPS' })
 */
export const PremiumFeature = (options: PremiumFeatureOptions) => 
  SetMetadata(PREMIUM_FEATURE_KEY, options);