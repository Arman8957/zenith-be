import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { FreemiumLimitException } from '../exceptions/freemium-limit.exception';
import { SubscriptionPlan, SubscriptionStatus } from '@prisma/client';

@Injectable()
export class FreemiumChecker {
  constructor(private prisma: PrismaService) {}

  async checkCanAddRestrictedApp(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        subscription: true,
        freemiumUsage: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Premium users can add unlimited apps
    if (this.isPremiumUser(user.subscription)) {
      return;
    }

    // Check current app count
    const currentCount = await this.prisma.restrictedApp.count({
      where: { userId, isEnabled: true },
    });

    const limit = user.freemiumUsage?.maxRestrictedApps || 3;

    if (currentCount >= limit) {
      throw new FreemiumLimitException('RESTRICTED_APPS_LIMIT', currentCount, limit);
    }
  }

  async checkCanCreateTask(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        subscription: true,
        freemiumUsage: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    if (this.isPremiumUser(user.subscription)) {
      return;
    }

    const currentCount = await this.prisma.userTask.count({
      where: { userId },
    });

    const limit = user.freemiumUsage?.maxTasks || 50;

    if (currentCount >= limit) {
      throw new FreemiumLimitException('TASKS_LIMIT', currentCount, limit);
    }
  }

  async checkHasCustomTasks(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        subscription: true,
        freemiumUsage: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    if (this.isPremiumUser(user.subscription)) {
      return;
    }

    if (!user.freemiumUsage?.hasCustomTasks) {
      throw new FreemiumLimitException('CUSTOM_TASKS_PREMIUM', 0, 0);
    }
  }

  private isPremiumUser(subscription: any): boolean {
    if (!subscription) {
      return false;
    }

    return (
      subscription.status === SubscriptionStatus.ACTIVE &&
      [SubscriptionPlan.PREMIUM_MONTHLY, SubscriptionPlan.PREMIUM_ANNUAL, SubscriptionPlan.LIFETIME]
        .includes(subscription.plan)
    );
  }

  async getFeatureAccess(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        subscription: true,
        freemiumUsage: true,
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const isPremium = this.isPremiumUser(user.subscription);

    if (isPremium) {
      return {
        isPremium: true,
        maxRestrictedApps: -1,
        maxTasks: -1,
        hasCustomTasks: true,
        hasAdvancedAnalytics: true,
        hasBreathingLibrary: true,
        hasAdFree: true,
      };
    }

    return {
      isPremium: false,
      maxRestrictedApps: user.freemiumUsage?.maxRestrictedApps || 3,
      maxTasks: user.freemiumUsage?.maxTasks || 50,
      hasCustomTasks: user.freemiumUsage?.hasCustomTasks || false,
      hasAdvancedAnalytics: user.freemiumUsage?.hasAdvancedAnalytics || false,
      hasBreathingLibrary: user.freemiumUsage?.hasBreathingLibrary || false,
      hasAdFree: user.freemiumUsage?.hasAdFree || false,
    };
  }
}
