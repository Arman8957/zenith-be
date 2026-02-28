// ══════════════════════════════════════════════════════════════
// FINAL FIXED FREEMIUM GUARD
// ══════════════════════════════════════════════════════════════
// File: src/common/guards/freemium.guard.ts

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import { PREMIUM_FEATURE_KEY, PremiumFeatureOptions } from '../decorators/premium-feature.decorator';
import { SubscriptionPlan, SubscriptionStatus } from '@prisma/client';

@Injectable()
export class FreemiumGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const premiumFeature = this.reflector.get<PremiumFeatureOptions>(
      PREMIUM_FEATURE_KEY,
      context.getHandler(),
    );

    if (!premiumFeature) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const userId = request.user?.id;

    if (!userId) {
      throw new ForbiddenException('User not authenticated');
    }

    const hasAccess = await this.checkFeatureAccess(userId, premiumFeature.feature);

    if (!hasAccess) {
      throw new ForbiddenException({
        code: 'PREMIUM_REQUIRED',
        message: premiumFeature.errorMessage || `This feature requires Premium subscription`,
        feature: premiumFeature.feature,
        upgradeUrl: 'zenith://subscription/plans',
      });
    }

    return true;
  }

  private async checkFeatureAccess(userId: string, feature: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        subscription: true,
        freemiumUsage: true,
      },
    });

    if (!user) {
      return false;
    }

    // FIX: Use explicit comparison instead of .includes()
    const isPremium = 
      user.subscription?.status === SubscriptionStatus.ACTIVE &&
      (user.subscription.plan === SubscriptionPlan.PREMIUM_MONTHLY ||
       user.subscription.plan === SubscriptionPlan.PREMIUM_ANNUAL ||
       user.subscription.plan === SubscriptionPlan.LIFETIME);

    if (isPremium) {
      return true;
    }

    const freemiumUsage = user.freemiumUsage;
    if (!freemiumUsage) {
      return false;
    }

    switch (feature) {
      case 'CUSTOM_TASKS':
        return freemiumUsage.hasCustomTasks;
      case 'ADVANCED_ANALYTICS':
        return freemiumUsage.hasAdvancedAnalytics;
      case 'BREATHING_LIBRARY':
        return freemiumUsage.hasBreathingLibrary;
      case 'AD_FREE':
        return freemiumUsage.hasAdFree;
      default:
        return false;
    }
  }
}