// ══════════════════════════════════════════════════════════════
// INSIGHTS CONTROLLER
// ══════════════════════════════════════════════════════════════
// File: src/modules/insights/insights.controller.ts

import {
  Controller,
  Get,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { InsightsService } from './insights.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { GetInsightsDto, TimePeriod } from './dto/get-insights.dto';
import { GetWeeklyReportDto } from './dto/get-insights.dto';
import { GetAppUsageDto } from './dto/get-insights.dto';
import { GetFocusScoreDto } from './dto/get-insights.dto';
import { GetComparisonDto } from './dto/get-insights.dto';

@Controller('api/v1/insights')
@UseGuards(JwtAuthGuard)
export class InsightsController {
  constructor(private readonly insightsService: InsightsService) {}

  // ══════════════════════════════════════════════════════════════
  // GET DASHBOARD INSIGHTS
  // ══════════════════════════════════════════════════════════════

  @Get()
  @HttpCode(HttpStatus.OK)
  async getDashboardInsights(@CurrentUser('id') userId: string) {
    const data = await this.insightsService.getDashboardInsights(userId);

    return {
      success: true,
      data,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // GET WEEKLY REPORT
  // ══════════════════════════════════════════════════════════════

  @Get('weekly-report')
  @HttpCode(HttpStatus.OK)
  async getWeeklyReport(
    @CurrentUser('id') userId: string,
    @Query('weekOffset') weekOffset?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const offset = weekOffset ? parseInt(weekOffset, 10) : 0;
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;

    const data = await this.insightsService.getWeeklyReport(userId, offset, start, end);

    return {
      success: true,
      data,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // GET APP USAGE ANALYTICS
  // ══════════════════════════════════════════════════════════════

  @Get('app-usage')
  @HttpCode(HttpStatus.OK)
  async getAppUsage(
    @CurrentUser('id') userId: string,
    @Query('period') period: string = 'week',
    @Query('appPackageName') appPackageName?: string,
  ) {
    const data = await this.insightsService.getAppUsageAnalytics(
      userId,
      period,
      appPackageName,
    );

    return {
      success: true,
      data,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // GET FOCUS SCORE TRENDS
  // ══════════════════════════════════════════════════════════════

  @Get('focus-score')
  @HttpCode(HttpStatus.OK)
  async getFocusScore(
    @CurrentUser('id') userId: string,
    @Query('period') period: string = 'week',
  ) {
    const data = await this.insightsService.getFocusScoreTrends(userId, period);

    return {
      success: true,
      data,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // GET STREAK INFORMATION
  // ══════════════════════════════════════════════════════════════

  @Get('streak')
  @HttpCode(HttpStatus.OK)
  async getStreak(@CurrentUser('id') userId: string) {
    const data = await this.insightsService.getStreakInfo(userId);

    return {
      success: true,
      data,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // GET MILESTONES & ACHIEVEMENTS
  // ══════════════════════════════════════════════════════════════

  @Get('milestones')
  @HttpCode(HttpStatus.OK)
  async getMilestones(@CurrentUser('id') userId: string) {
    // TODO: Implement milestone tracking
    return {
      success: true,
      data: {
        recentAchievements: [],
        progress: [],
        badges: [],
      },
    };
  }

  // ══════════════════════════════════════════════════════════════
  // GET COMPARATIVE ANALYTICS
  // ══════════════════════════════════════════════════════════════

  @Get('comparison')
  @HttpCode(HttpStatus.OK)
  async getComparison(
    @CurrentUser('id') userId: string,
    @Query('period') period: string = 'week',
  ) {
    const data = await this.insightsService.getComparativeAnalytics(userId, period);

    return {
      success: true,
      data,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // EXPORT DATA
  // ══════════════════════════════════════════════════════════════

  @Get('export')
  @HttpCode(HttpStatus.OK)
  async exportData(
    @CurrentUser('id') userId: string,
    @Query('format') format: 'json' | 'csv' | 'pdf' = 'json',
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('includePersonalData') includePersonalData: string = 'true',
  ) {
    // TODO: Implement data export functionality
    // For now, return a mock response

    const downloadUrl = `https://storage.zenith.app/exports/user_${userId}_export_${new Date().toISOString().split('T')[0]}.${format}`;

    return {
      success: true,
      data: {
        downloadUrl,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        fileSize: 245678,
        format,
      },
    };
  }
}

// ──────────────────────────────────────────────────────────────
// File: src/modules/insights/insights.module.ts
// ──────────────────────────────────────────────────────────────

