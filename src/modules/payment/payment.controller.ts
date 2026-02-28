

import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PaymentService } from './payment.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { VerifyPurchaseDto } from './dto/verify-purchase.dto';
import { RestorePurchaseDto } from './dto/restore-purchase.dto';
import { CancelSubscriptionDto } from './dto/cancel-subscription.dto';
import { ApplyPromoDto } from './dto/apply-promo.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { SubscriptionStatusResponse } from './interfaces/subscription.interface';

@Controller('api/v1/subscription')
@UseGuards(JwtAuthGuard)
export class PaymentController {
  constructor(
    private readonly paymentService: PaymentService,
    private readonly prisma: PrismaService, 
  ) {}

  // ══════════════════════════════════════════════════════════════
  // GET SUBSCRIPTION STATUS
  // ══════════════════════════════════════════════════════════════

@Get('status')
async getStatus(
  @CurrentUser('id') userId: string,
): Promise<SubscriptionStatusResponse> {
  return this.paymentService.getSubscriptionStatus(userId);
}

  // ══════════════════════════════════════════════════════════════
  // GET AVAILABLE PRODUCTS
  // ══════════════════════════════════════════════════════════════

  @Get('products')
  async getProducts(
    @Query('platform') platform: 'android' | 'ios',
    @CurrentUser('id') userId: string,
  ) {
    return this.paymentService.getAvailableProducts(platform, userId);
  }

  // ══════════════════════════════════════════════════════════════
  // VERIFY PURCHASE
  // ══════════════════════════════════════════════════════════════

  @Post('verify')
  async verifyPurchase(
    @CurrentUser('id') userId: string,
    @Body() verifyDto: VerifyPurchaseDto,
  ) {
    return this.paymentService.verifyPurchase(userId, verifyDto);
  }

  // ══════════════════════════════════════════════════════════════
  // RESTORE PURCHASES
  // ══════════════════════════════════════════════════════════════

  @Post('restore')
  async restorePurchases(
    @CurrentUser('id') userId: string,
    @Body() restoreDto: RestorePurchaseDto,
  ) {
    return this.paymentService.restorePurchases(userId, restoreDto);
  }

  // ══════════════════════════════════════════════════════════════
  // CANCEL SUBSCRIPTION
  // ══════════════════════════════════════════════════════════════

  @Post('cancel')
  async cancelSubscription(
    @CurrentUser('id') userId: string,
    @Body() cancelDto: CancelSubscriptionDto,
  ) {
    return this.paymentService.cancelSubscription(userId, cancelDto);
  }

  // ══════════════════════════════════════════════════════════════
  // REACTIVATE SUBSCRIPTION
  // ══════════════════════════════════════════════════════════════

  @Post('reactivate')
  async reactivateSubscription(@CurrentUser('id') userId: string) {
    return this.paymentService.reactivateSubscription(userId);
  }

  // ══════════════════════════════════════════════════════════════
  // APPLY PROMO CODE
  // ══════════════════════════════════════════════════════════════

  @Post('apply-promo')
  async applyPromo(
    @CurrentUser('id') userId: string,
    @Body() applyDto: ApplyPromoDto,
  ) {
    return this.paymentService.applyPromoCode(userId, applyDto);
  }

  // ══════════════════════════════════════════════════════════════
  // GET TRANSACTION HISTORY
  // ══════════════════════════════════════════════════════════════

  @Get('transactions')
  async getTransactions(
    @CurrentUser('id') userId: string,
    @Query('limit') limit: string = '20',
    @Query('offset') offset: string = '0',
  ) {
    return this.paymentService.getTransactions(
      userId,
      parseInt(limit, 10),
      parseInt(offset, 10),
    );
  }

  // ══════════════════════════════════════════════════════════════
  // CHECK FEATURE ACCESS
  // ══════════════════════════════════════════════════════════════

  @Post('check-feature')
  async checkFeature(
    @CurrentUser('id') userId: string,
    @Body('feature') feature: string,
  ) {
    const status = await this.paymentService.getSubscriptionStatus(userId);
    
    // Premium users have access to everything
    if (status.features.maxRestrictedApps === -1) {
      return {
        allowed: true,
        isPremium: true,
        currentUsage: -1,
        limit: -1,
      };
    }

    // Check specific feature limits for free users
    switch (feature) {
      case 'ADD_RESTRICTED_APP':
        const appsCount = await this.prisma.restrictedApp.count({
          where: { userId, isEnabled: true },
        });
        return {
          allowed: appsCount < status.features.maxRestrictedApps,
          isPremium: false,
          currentUsage: appsCount,
          limit: status.features.maxRestrictedApps,
        };

      case 'CREATE_CUSTOM_TASK':
        return {
          allowed: status.features.hasCustomTasks,
          isPremium: false,
          featureName: 'Custom Tasks',
        };

      default:
        return {
          allowed: true,
        };
    }
  }
}