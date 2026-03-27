// ══════════════════════════════════════════════════════════════
// INSIGHTS SERVICE
// ══════════════════════════════════════════════════════════════
// File: src/modules/insights/insights.service.ts

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { DateHelper } from '../../common/helpers/date.helper';
import dayjs from 'dayjs';
// import * as weekOfYear from 'dayjs/plugin/weekOfYear';
import {
  DashboardInsights,
  WeeklyReport,
  AppUsageAnalytics,
  FocusScoreTrends,
} from './interfaces/insights.interface';

import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import weekOfYear from 'dayjs/plugin/weekOfYear';
dayjs.extend(weekOfYear);
dayjs.extend(utc);
dayjs.extend(timezone);

@Injectable()
export class InsightsService {
  constructor(private prisma: PrismaService) {}

  // ══════════════════════════════════════════════════════════════
  // GET DASHBOARD INSIGHTS
  // ══════════════════════════════════════════════════════════════

  async getDashboardInsights(userId: string): Promise<DashboardInsights> {
    const weekStart = DateHelper.startOfWeek(new Date());
    const weekEnd = DateHelper.endOfWeek(new Date());

    // Get current week stats
    const weeklyStats = await this.prisma.dailyStats.findMany({
      where: {
        userId,
        date: {
          gte: weekStart,
          lte: weekEnd,
        },
      },
      orderBy: { date: 'asc' },
    });

    // Get user info
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        focusScore: true,
        streakDays: true,
      },
    });

    // Calculate time saved this week (in hours)
    const totalTimeSavedSec = weeklyStats.reduce((sum, stat) => sum + stat.totalFocusTime, 0);
    const timeSavedHours = Math.round((totalTimeSavedSec / 3600) * 10) / 10;

    // Calculate average pauses per day
    const totalPauses = weeklyStats.reduce((sum, stat) => sum + stat.appsBlocked, 0);
    const avgPausesPerDay = Math.round((totalPauses / Math.max(weeklyStats.length, 1)) * 10) / 10;

    // Calculate task completion rate
    const totalCompleted = weeklyStats.reduce((sum, stat) => sum + stat.tasksCompleted, 0);
    const totalTasks = weeklyStats.reduce((sum, stat) => sum + stat.tasksTotal, 0);
    const taskCompletionRate = totalTasks > 0 ? Math.round((totalCompleted / totalTasks) * 100) : 0;

    // Screen time saved by day
    const screenTimeSaved = weeklyStats.map((stat) => ({
      day: dayjs(stat.date).format('ddd').toUpperCase(),
      minutes: Math.round(stat.totalFocusTime / 60),
    }));

    // Get top resisted apps
    const topAppsResisted = await this.getTopResistedApps(userId, weekStart, weekEnd);

    // Get motivational message
    const motivationalMessage = this.generateMotivationalMessage(
      totalPauses,
      timeSavedHours,
      user?.streakDays || 0,
    );

    return {
      currentWeek: {
        timeSavedHours,
        avgPausesPerDay,
        taskCompletionRate,
        streakDays: user?.streakDays || 0,
      },
      screenTimeSaved: {
        thisWeek: screenTimeSaved,
        totalMinutes: Math.round(totalTimeSavedSec / 60),
      },
      topAppsResisted,
      focusStreak: {
        currentStreak: user?.streakDays || 0,
        longestStreak: await this.getLongestStreak(userId),
        message: this.getStreakMessage(user?.streakDays || 0),
      },
      motivationalMessage,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // GET WEEKLY REPORT
  // ══════════════════════════════════════════════════════════════

  async getWeeklyReport(
    userId: string,
    weekOffset: number = 0,
    customStartDate?: Date,
    customEndDate?: Date,
  ): Promise<WeeklyReport> {
    // Calculate date range
    let startDate: Date;
    let endDate: Date;

    if (customStartDate && customEndDate) {
      startDate = customStartDate;
      endDate = customEndDate;
    } else {
      const now = new Date();
      startDate = DateHelper.startOfWeek(dayjs(now).add(weekOffset, 'week').toDate());
      endDate = DateHelper.endOfWeek(dayjs(now).add(weekOffset, 'week').toDate());
    }

    // Get stats for the period
    const stats = await this.prisma.dailyStats.findMany({
      where: {
        userId,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { date: 'asc' },
    });

    // Get previous week stats for comparison
    const prevWeekStart = DateHelper.startOfWeek(dayjs(startDate).subtract(1, 'week').toDate());
    const prevWeekEnd = DateHelper.endOfWeek(dayjs(startDate).subtract(1, 'week').toDate());
    const prevWeekStats = await this.prisma.dailyStats.findMany({
      where: {
        userId,
        date: {
          gte: prevWeekStart,
          lte: prevWeekEnd,
        },
      },
    });

    // Calculate summary
    const totalTimeSavedMinutes = Math.round(
      stats.reduce((sum, stat) => sum + stat.totalFocusTime, 0) / 60,
    );
    const totalDistractionsResisted = stats.reduce((sum, stat) => sum + stat.appsBlocked, 0);
    const totalCompleted = stats.reduce((sum, stat) => sum + stat.tasksCompleted, 0);
    const totalTasks = stats.reduce((sum, stat) => sum + stat.tasksTotal, 0);
    const taskCompletionRate = totalTasks > 0 ? Math.round((totalCompleted / totalTasks) * 100) : 0;
    const breathingSessionsCompleted = stats.reduce((sum, stat) => sum + stat.breathingExercises, 0);
    const totalBreathingMinutes = Math.round(
      stats.reduce((sum, stat) => sum + stat.totalBreathingTime, 0) / 60,
    );

    // Get user's focus score change
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { focusScore: true, streakDays: true },
    });

    const focusScoreChange = '+12%'; // TODO: Calculate actual change

    // Daily breakdown
    const dailyBreakdown = stats.map((stat) => ({
      date: DateHelper.formatDate(stat.date, 'YYYY-MM-DD'),
      dayOfWeek: dayjs(stat.date).format('ddd').toUpperCase(),
      tasksCompleted: stat.tasksCompleted,
      tasksTotal: stat.tasksTotal,
      timeSavedMinutes: Math.round(stat.totalFocusTime / 60),
      appsBlocked: stat.appsBlocked,
      breathingSessions: stat.breathingExercises,
      focusScore: user?.focusScore || 0,
    }));

    // Top achievements
    const topAchievements = await this.getTopAchievements(userId, stats);

    // Comparison to previous week
    const prevTimeSaved = prevWeekStats.reduce((sum, stat) => sum + stat.totalFocusTime, 0) / 60;
    const prevCompleted = prevWeekStats.reduce((sum, stat) => sum + stat.tasksCompleted, 0);
    const prevTotal = prevWeekStats.reduce((sum, stat) => sum + stat.tasksTotal, 0);
    const prevTaskRate = prevTotal > 0 ? (prevCompleted / prevTotal) * 100 : 0;
    const prevDistractions = prevWeekStats.reduce((sum, stat) => sum + stat.appsBlocked, 0);
    const prevBreathing = prevWeekStats.reduce((sum, stat) => sum + stat.breathingExercises, 0);

    const comparisonToPreviousWeek = {
      timeSavedChange: this.calculatePercentChange(totalTimeSavedMinutes, prevTimeSaved),
      taskCompletionChange: this.calculatePercentChange(taskCompletionRate, prevTaskRate),
      distractionsResistedChange: this.calculatePercentChange(
        totalDistractionsResisted,
        prevDistractions,
      ),
      breathingSessionsChange: this.calculatePercentChange(
        breathingSessionsCompleted,
        prevBreathing,
      ),
    };

    return {
      period: {
        startDate: DateHelper.formatDate(startDate, 'YYYY-MM-DD'),
        endDate: DateHelper.formatDate(endDate, 'YYYY-MM-DD'),
        weekNumber: dayjs(startDate).week(),
      },
      summary: {
        totalTimeSavedMinutes,
        totalDistractionsResisted,
        taskCompletionRate,
        breathingSessionsCompleted,
        totalBreathingMinutes,
        focusScoreChange,
        streakMaintained: stats.length >= 7,
      },
      dailyBreakdown,
      topAchievements,
      comparisonToPreviousWeek,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // GET APP USAGE ANALYTICS
  // ══════════════════════════════════════════════════════════════

  async getAppUsageAnalytics(
    userId: string,
    period: string = 'week',
    appPackageName?: string,
  ): Promise<AppUsageAnalytics> {
    const { startDate, endDate } = this.getDateRangeForPeriod(period);

    // Get restricted apps with their usage data
    const apps = await this.prisma.restrictedApp.findMany({
      where: {
        userId,
        ...(appPackageName && { packageName: appPackageName }),
      },
      include: {
        unlockSessions: {
          where: {
            unlockedAt: {
              gte: startDate,
              lte: endDate,
            },
          },
          orderBy: { unlockedAt: 'desc' },
        },
      },
    });

    const appStats = apps.map((app) => {
      const sessions = app.unlockSessions;

      // Calculate stats
      const totalBlockAttempts = sessions.length;
      const successfulPauses = sessions.filter((s) => s.breathingDuration > 0).length;
      const totalBreathingTime = sessions.reduce((sum, s) => sum + s.breathingDuration, 0);
      const totalUsageTime = sessions.reduce((sum, s) => sum + s.usageDuration, 0);

      // Calculate potential usage time (if they completed breathing each time)
      const potentialUsageTime = totalBlockAttempts * 30 * 60; // Assume 30 min per block
      const timeSaved = potentialUsageTime - totalUsageTime;

      return {
        packageName: app.packageName,
        appName: app.appName,
        iconUrl: app.iconUrl,
        stats: {
          totalBlockAttempts,
          successfulPauses,
          breathingSessionsTriggered: successfulPauses,
          totalBreathingMinutes: Math.round(totalBreathingTime / 60),
          averageBarrierSeconds: app.barrierSeconds,
          unlockDuration: Math.round(totalUsageTime / 60), // Total time actually spent
          actualUsageMinutes: Math.round(totalUsageTime / 60),
          timeSavedMinutes: Math.round(timeSaved / 60),
        },
        ...(appPackageName && {
          timeline: sessions.slice(0, 20).map((s) => ({
            timestamp: s.unlockedAt.toISOString(),
            action: 'BLOCKED',
            breathingCompleted: s.breathingDuration > 0,
            usageDuration: Math.round(s.usageDuration / 60),
          })),
        }),
      };
    });

    return {
      period,
      apps: appStats,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // GET FOCUS SCORE TRENDS
  // ══════════════════════════════════════════════════════════════

  async getFocusScoreTrends(
    userId: string,
    period: string = 'week',
  ): Promise<FocusScoreTrends> {
    const { startDate, endDate } = this.getDateRangeForPeriod(period);

    // Get user's current focus score
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { focusScore: true, streakDays: true },
    });

    // Get historical stats
    const stats = await this.prisma.dailyStats.findMany({
      where: {
        userId,
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { date: 'asc' },
    });

    // Calculate historical focus scores
    const history = stats.map((stat) => {
      const score = this.calculateDailyFocusScore(
        stat.tasksCompleted,
        stat.tasksTotal,
        stat.appsBlocked,
        stat.breathingExercises,
      );

      return {
        date: DateHelper.formatDate(stat.date, 'YYYY-MM-DD'),
        score,
        tasksCompleted: stat.tasksCompleted,
        distractionsResisted: stat.appsBlocked,
      };
    });

    // Determine trend
    const currentScore = user?.focusScore || 0;
    const avgPreviousScore =
      history.length > 1
        ? history.slice(0, -1).reduce((sum, h) => sum + h.score, 0) / (history.length - 1)
        : currentScore;

    const changePercent =
      avgPreviousScore > 0
        ? Math.round(((currentScore - avgPreviousScore) / avgPreviousScore) * 100 * 10) / 10
        : 0;

    const trend =
      changePercent > 5 ? 'IMPROVING' : changePercent < -5 ? 'DECLINING' : 'STABLE';

    // Calculate breakdown
    const breakdown = this.calculateFocusScoreBreakdown(userId, stats, user?.streakDays || 0);

    // Generate recommendations
    const recommendations = this.generateFocusRecommendations(breakdown, user?.streakDays || 0);

    return {
      currentScore,
      trend,
      changePercent,
      history,
      breakdown,
      recommendations,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // GET STREAK INFORMATION
  // ══════════════════════════════════════════════════════════════

  async getStreakInfo(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        streakDays: true,
        lastActiveDate: true,
      },
    });

    const currentStreak = user?.streakDays || 0;
    const longestStreak = await this.getLongestStreak(userId);

    // Determine next milestone
    const milestones = [7, 14, 30, 60, 90, 180, 365];
    const nextMilestone = milestones.find((m) => m > currentStreak) || milestones[milestones.length - 1];

    // Check risk level
    const lastActive = user?.lastActiveDate ? dayjs(user.lastActiveDate) : null;
    const hoursSinceActive = lastActive ? dayjs().diff(lastActive, 'hour') : 24;
    const riskLevel =
      hoursSinceActive < 12 ? 'SAFE' : hoursSinceActive < 20 ? 'MODERATE' : 'AT_RISK';

    return {
      currentStreak,
      longestStreak,
      streakHistory: [], // TODO: Implement streak history tracking
      nextMilestone: {
        days: nextMilestone,
        daysRemaining: nextMilestone - currentStreak,
        reward: this.getMilestoneReward(nextMilestone),
      },
      riskLevel,
      lastCompletionDate: user?.lastActiveDate || null,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // GET COMPARATIVE ANALYTICS
  // ══════════════════════════════════════════════════════════════

  async getComparativeAnalytics(userId: string, period: string = 'week') {
    const { startDate, endDate } = this.getDateRangeForPeriod(period);

    // Get user stats
    const userStats = await this.prisma.dailyStats.findMany({
      where: {
        userId,
        date: { gte: startDate, lte: endDate },
      },
    });

    const userTimeSaved = userStats.reduce((sum, s) => sum + s.totalFocusTime, 0) / 60;
    const userTasks = userStats.reduce((sum, s) => sum + s.tasksCompleted, 0);
    const userTotal = userStats.reduce((sum, s) => sum + s.tasksTotal, 0);
    const userTaskRate = userTotal > 0 ? (userTasks / userTotal) * 100 : 0;
    const userDistractions = userStats.reduce((sum, s) => sum + s.appsBlocked, 0);

    const avgTimeSavedPerDay = userStats.length > 0 ? userTimeSaved / userStats.length : 0;
    const avgDistractionsPerDay = userStats.length > 0 ? userDistractions / userStats.length : 0;

    // Get community averages (simplified - in production, calculate from all active users)
    const communityAverage = {
      avgTimeSavedPerDay: 38.2,
      taskCompletionRate: 72,
      distractionsResistedPerDay: 6.4,
    };

    // Calculate percentiles (simplified)
    const percentile = {
      timeSaved: this.calculatePercentile(avgTimeSavedPerDay, communityAverage.avgTimeSavedPerDay),
      taskCompletion: this.calculatePercentile(userTaskRate, communityAverage.taskCompletionRate),
      distractionsResisted: this.calculatePercentile(
        avgDistractionsPerDay,
        communityAverage.distractionsResistedPerDay,
      ),
    };

    // Generate insights
    const insights: string[] = [];
    if (percentile.timeSaved > 60) {
      insights.push(
        `You're saving ${Math.round(((avgTimeSavedPerDay - communityAverage.avgTimeSavedPerDay) / communityAverage.avgTimeSavedPerDay) * 100)}% more time than the average user!`,
      );
    }
    if (percentile.taskCompletion > 80) {
      insights.push(
        `Your task completion rate is in the top ${100 - percentile.taskCompletion}% of users.`,
      );
    }

    return {
      userStats: {
        avgTimeSavedPerDay: Math.round(avgTimeSavedPerDay * 10) / 10,
        taskCompletionRate: Math.round(userTaskRate),
        distractionsResistedPerDay: Math.round(avgDistractionsPerDay * 10) / 10,
      },
      communityAverage,
      percentile,
      insights,
    };
  }

  // ══════════════════════════════════════════════════════════════
  // HELPER METHODS
  // ══════════════════════════════════════════════════════════════

  private async getTopResistedApps(userId: string, startDate: Date, endDate: Date) {
    const apps = await this.prisma.restrictedApp.findMany({
      where: {
        userId,
        unlockSessions: {
          some: {
            unlockedAt: {
              gte: startDate,
              lte: endDate,
            },
          },
        },
      },
      include: {
        unlockSessions: {
          where: {
            unlockedAt: {
              gte: startDate,
              lte: endDate,
            },
          },
        },
      },
      take: 3,
    });

    return apps.map((app, index) => {
      const totalAttempts = app.unlockSessions.length;
      const successfulPauses = app.unlockSessions.filter((s) => s.breathingDuration > 0).length;
      const resistanceRate =
        totalAttempts > 0 ? Math.round((successfulPauses / totalAttempts) * 100 * 10) / 10 : 0;

      return {
        rank: index + 1,
        appName: app.appName,
        packageName: app.packageName,
        iconUrl: app.iconUrl,
        successfulPauses,
        totalAttempts,
        resistanceRate,
      };
    });
  }

  private async getLongestStreak(userId: string): Promise<number> {
    // TODO: Implement actual longest streak calculation
    // This would require tracking streak history
    return 12;
  }

  private calculateDailyFocusScore(
    tasksCompleted: number,
    tasksTotal: number,
    appsBlocked: number,
    breathingSessions: number,
  ): number {
    const taskWeight = 0.4;
    const distractionWeight = 0.3;
    const breathingWeight = 0.3;

    const taskScore = tasksTotal > 0 ? (tasksCompleted / tasksTotal) * 100 : 0;
    const distractionScore = Math.min((appsBlocked / 10) * 100, 100); // Max at 10 blocks
    const breathingScore = Math.min((breathingSessions / 5) * 100, 100); // Max at 5 sessions

    return Math.round(
      taskScore * taskWeight + distractionScore * distractionWeight + breathingScore * breathingWeight,
    );
  }

  private calculateFocusScoreBreakdown(userId: string, stats: any[], streakDays: number) {
    const totalTasks = stats.reduce((sum, s) => sum + s.tasksTotal, 0);
    const completedTasks = stats.reduce((sum, s) => sum + s.tasksCompleted, 0);
    const taskScore = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

    const totalDistractions = stats.reduce((sum, s) => sum + s.appsBlocked, 0);
    const distractionScore = Math.min((totalDistractions / (stats.length * 10)) * 100, 100);

    const consistencyScore = Math.min((streakDays / 7) * 100, 100);

    const totalBreathing = stats.reduce((sum, s) => sum + s.breathingExercises, 0);
    const breathingScore = Math.min((totalBreathing / (stats.length * 5)) * 100, 100);

    return {
      taskCompletion: {
        weight: 40,
        score: Math.round(taskScore),
        contribution: Math.round(taskScore * 0.4),
      },
      distractionResistance: {
        weight: 30,
        score: Math.round(distractionScore),
        contribution: Math.round(distractionScore * 0.3),
      },
      consistency: {
        weight: 20,
        score: Math.round(consistencyScore),
        contribution: Math.round(consistencyScore * 0.2),
      },
      breathingPractice: {
        weight: 10,
        score: Math.round(breathingScore),
        contribution: Math.round(breathingScore * 0.1),
      },
    };
  }

  private generateFocusRecommendations(breakdown: any, streakDays: number): string[] {
    const recommendations: string[] = [];

    if (breakdown.consistency.score < 50) {
      recommendations.push('Try to maintain your streak for better consistency scores');
    }

    if (breakdown.breathingPractice.score < 30) {
      recommendations.push('Incorporate more breathing exercises throughout the day');
    }

    if (breakdown.taskCompletion.score < 70) {
      recommendations.push('Focus on completing your daily tasks to boost your score');
    }

    return recommendations;
  }

  private async getTopAchievements(userId: string, stats: any[]) {
    const achievements: any[] = [];

    // Perfect day achievement
    const perfectDays = stats.filter((s) => s.tasksCompleted > 0 && s.tasksCompleted === s.tasksTotal);
    if (perfectDays.length > 0) {
      achievements.push({
        type: 'PERFECT_DAY',
        title: 'Perfect Day',
        description: `Completed all tasks on ${dayjs(perfectDays[0].date).format('dddd')}`,
        date: DateHelper.formatDate(perfectDays[0].date, 'YYYY-MM-DD'),
        icon: '🎯',
      });
    }

    return achievements;
  }

  private getDateRangeForPeriod(period: string): { startDate: Date; endDate: Date } {
    const now = new Date();

    switch (period) {
      case 'day':
        return {
          startDate: DateHelper.startOfDay(now),
          endDate: DateHelper.endOfDay(now),
        };
      case 'week':
        return {
          startDate: DateHelper.startOfWeek(now),
          endDate: DateHelper.endOfWeek(now),
        };
      case 'month':
        return {
          startDate: new Date(now.getFullYear(), now.getMonth(), 1),
          endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0),
        };
      default:
        return {
          startDate: DateHelper.startOfWeek(now),
          endDate: DateHelper.endOfWeek(now),
        };
    }
  }

  private calculatePercentChange(current: number, previous: number): string {
    if (previous === 0) return current > 0 ? '+100%' : '0%';

    const change = ((current - previous) / previous) * 100;
    const sign = change >= 0 ? '+' : '';

    return `${sign}${Math.round(change)}%`;
  }

  private calculatePercentile(userValue: number, avgValue: number): number {
    // Simplified percentile calculation
    if (userValue >= avgValue * 1.5) return 90;
    if (userValue >= avgValue * 1.2) return 75;
    if (userValue >= avgValue) return 60;
    if (userValue >= avgValue * 0.8) return 40;
    return 25;
  }

  private generateMotivationalMessage(
    totalPauses: number,
    timeSaved: number,
    streakDays: number,
  ): string {
    if (streakDays >= 30) {
      return `Amazing! ${streakDays}-day streak! You've resisted ${totalPauses} distractions this week and saved ${timeSaved} hours. You're a mindfulness master! 🏆`;
    }

    if (totalPauses >= 50) {
      return `You've resisted ${totalPauses} distractions this week. That's incredible progress towards a more mindful digital life! 🎉`;
    }

    if (timeSaved >= 5) {
      return `You saved ${timeSaved} hours this week! That's time you got back for what matters most. Keep it up! ⭐`;
    }

    return `You're making progress! Every mindful pause brings you closer to your goals. 💪`;
  }

  private getStreakMessage(streakDays: number): string {
    if (streakDays >= 30) return "You're on fire! Keep up the amazing work! 🔥";
    if (streakDays >= 7) return 'One week strong! Keep the momentum going! 💪';
    if (streakDays >= 3) return 'Great start! Keep building your habit! 🌱';
    return "Let's start your streak today! 🚀";
  }

  private getMilestoneReward(days: number): string {
    const rewards: Record<number, string> = {
      7: 'Week Warrior Badge',
      14: 'Two Week Champion',
      30: 'Monthly Master Badge',
      60: '2-Month Milestone',
      90: 'Quarter Year Achievement',
      180: 'Half Year Hero',
      365: 'Year-Long Legend',
    };

    return rewards[days] || `${days}-Day Achievement`;
  }
}