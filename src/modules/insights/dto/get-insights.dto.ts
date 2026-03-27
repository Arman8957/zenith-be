import { IsOptional, IsEnum, IsString, IsDateString, IsInt, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';

export enum TimePeriod {
  DAY = 'day',
  WEEK = 'week',
  MONTH = 'month',
  QUARTER = 'quarter',
  YEAR = 'year',
  ALL = 'all',
}

export class GetInsightsDto {
  @IsOptional()
  @IsEnum(TimePeriod)
  period?: TimePeriod = TimePeriod.WEEK;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}

// ──────────────────────────────────────────────────────────────
// File: src/modules/insights/dto/get-weekly-report.dto.ts
// ──────────────────────────────────────────────────────────────

export class GetWeeklyReportDto {
  @IsOptional()
  @IsInt()
  @Transform(({ value }) => parseInt(value, 10))
  weekOffset?: number = 0; // 0 = current week, -1 = last week

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}

// ──────────────────────────────────────────────────────────────
// File: src/modules/insights/dto/get-app-usage.dto.ts
// ──────────────────────────────────────────────────────────────

export class GetAppUsageDto {
  @IsOptional()
  @IsEnum(TimePeriod)
  period?: TimePeriod = TimePeriod.WEEK;

  @IsOptional()
  @IsString()
  appPackageName?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}

// ──────────────────────────────────────────────────────────────
// File: src/modules/insights/dto/get-focus-score.dto.ts
// ──────────────────────────────────────────────────────────────

export class GetFocusScoreDto {
  @IsOptional()
  @IsEnum(TimePeriod)
  period?: TimePeriod = TimePeriod.WEEK;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}

// ──────────────────────────────────────────────────────────────
// File: src/modules/insights/dto/get-comparison.dto.ts
// ──────────────────────────────────────────────────────────────

export class GetComparisonDto {
  @IsOptional()
  @IsEnum(TimePeriod)
  period?: TimePeriod = TimePeriod.WEEK;
}

// ──────────────────────────────────────────────────────────────
// File: src/modules/insights/dto/export-data.dto.ts
// ──────────────────────────────────────────────────────────────

export enum ExportFormat {
  JSON = 'json',
  CSV = 'csv',
  PDF = 'pdf',
}

export class ExportDataDto {
  @IsEnum(ExportFormat)
  format!: ExportFormat;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  includePersonalData?: boolean = true;
}

// ──────────────────────────────────────────────────────────────
// File: src/modules/insights/interfaces/insights.interface.ts
// ──────────────────────────────────────────────────────────────

export interface DashboardInsights {
  currentWeek: {
    timeSavedHours: number;
    avgPausesPerDay: number;
    taskCompletionRate: number;
    streakDays: number;
  };
  screenTimeSaved: {
    thisWeek: Array<{
      day: string;
      minutes: number;
    }>;
    totalMinutes: number;
  };
  topAppsResisted: Array<{
    rank: number;
    appName: string;
    packageName: string;
    iconUrl: string | null;
    successfulPauses: number;
    totalAttempts: number;
    resistanceRate: number;
  }>;
  focusStreak: {
    currentStreak: number;
    longestStreak: number;
    message: string;
  };
  motivationalMessage: string;
}

export interface WeeklyReport {
  period: {
    startDate: string;
    endDate: string;
    weekNumber: number;
  };
  summary: {
    totalTimeSavedMinutes: number;
    totalDistractionsResisted: number;
    taskCompletionRate: number;
    breathingSessionsCompleted: number;
    totalBreathingMinutes: number;
    focusScoreChange: string;
    streakMaintained: boolean;
  };
  dailyBreakdown: Array<{
    date: string;
    dayOfWeek: string;
    tasksCompleted: number;
    tasksTotal: number;
    timeSavedMinutes: number;
    appsBlocked: number;
    breathingSessions: number;
    focusScore: number;
  }>;
  topAchievements: Array<{
    type: string;
    title: string;
    description: string;
    date?: string;
    icon: string;
  }>;
  comparisonToPreviousWeek: {
    timeSavedChange: string;
    taskCompletionChange: string;
    distractionsResistedChange: string;
    breathingSessionsChange: string;
  };
}

export interface AppUsageAnalytics {
  period: string;
  apps: Array<{
    packageName: string;
    appName: string;
    iconUrl: string | null;
    stats: {
      totalBlockAttempts: number;
      successfulPauses: number;
      breathingSessionsTriggered: number;
      totalBreathingMinutes: number;
      averageBarrierSeconds: number;
      unlockDuration: number;
      actualUsageMinutes: number;
      timeSavedMinutes: number;
    };
    timeline?: Array<{
      timestamp: string;
      action: string;
      breathingCompleted: boolean;
      usageDuration: number;
    }>;
  }>;
}

export interface FocusScoreTrends {
  currentScore: number;
  trend: 'IMPROVING' | 'DECLINING' | 'STABLE';
  changePercent: number;
  history: Array<{
    date: string;
    score: number;
    tasksCompleted: number;
    distractionsResisted: number;
  }>;
  breakdown: {
    taskCompletion: {
      weight: number;
      score: number;
      contribution: number;
    };
    distractionResistance: {
      weight: number;
      score: number;
      contribution: number;
    };
    consistency: {
      weight: number;
      score: number;
      contribution: number;
    };
    breathingPractice: {
      weight: number;
      score: number;
      contribution: number;
    };
  };
  recommendations: string[];
}