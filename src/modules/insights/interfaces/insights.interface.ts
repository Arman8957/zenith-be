// File: src/modules/insights/interfaces/insights.interface.ts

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
  topAchievements: any[];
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

export interface StreakInfo {
  currentStreak: number;
  longestStreak: number;
  streakHistory: any[];
  nextMilestone: {
    days: number;
    daysRemaining: number;
    reward: string;
  };
  riskLevel: 'SAFE' | 'MODERATE' | 'AT_RISK';
  lastCompletionDate: Date | null;
}

export interface ComparativeAnalytics {
  userStats: {
    avgTimeSavedPerDay: number;
    taskCompletionRate: number;
    distractionsResistedPerDay: number;
  };
  communityAverage: {
    avgTimeSavedPerDay: number;
    taskCompletionRate: number;
    distractionsResistedPerDay: number;
  };
  percentile: {
    timeSaved: number;
    taskCompletion: number;
    distractionsResisted: number;
  };
  insights: string[];
}