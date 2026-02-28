export const FEATURE_ACCESS = {
  FREE: {
    maxRestrictedApps: 3,
    maxTasks: 50,
    hasCustomTasks: false,
    hasAdvancedAnalytics: false,
    hasBreathingLibrary: false,
    hasAdFree: false,
    analyticsDays: 7,
  },
  PREMIUM: {
    maxRestrictedApps: -1, // Unlimited
    maxTasks: -1, // Unlimited
    hasCustomTasks: true,
    hasAdvancedAnalytics: true,
    hasBreathingLibrary: true,
    hasAdFree: true,
    analyticsDays: -1, // Unlimited
  },
} as const;

export const SUBSCRIPTION_PRODUCTS = {
  GOOGLE_PLAY: {
    MONTHLY: 'zenith_premium_monthly',
    ANNUAL: 'zenith_premium_annual',
    LIFETIME: 'zenith_premium_lifetime',
  },
  APPLE: {
    MONTHLY: 'com.zenith.premium.monthly',
    ANNUAL: 'com.zenith.premium.annual',
    LIFETIME: 'com.zenith.premium.lifetime',
  },
} as const;

// ──────────────────────────────────────────────────────────────
// File: src/common/constants/notification-templates.constants.ts
// ──────────────────────────────────────────────────────────────

import { NotificationType, NotificationPriority } from '../enums/notification-type.enum';

export const NOTIFICATION_TEMPLATES = {
  TASK_REMINDER: {
    type: NotificationType.TASK_REMINDER,
    priority: NotificationPriority.NORMAL,
    title: '{{tasksRemaining}} tasks remaining',
    body: 'Complete your daily tasks to unlock your apps!',
    actionUrl: 'zenith://tasks',
  },
  STREAK_REMINDER: {
    type: NotificationType.STREAK_REMINDER,
    priority: NotificationPriority.HIGH,
    title: 'Don\'t break your {{streakDays}}-day streak! 🔥',
    body: 'Complete at least one task today to keep your streak alive',
    actionUrl: 'zenith://tasks',
  },
  TASK_COMPLETION: {
    type: NotificationType.TASK_COMPLETION,
    priority: NotificationPriority.NORMAL,
    title: 'Great job! 🎉',
    body: 'You completed all {{tasksCompleted}} tasks today!',
    actionUrl: 'zenith://insights',
  },
  MILESTONE: {
    type: NotificationType.MILESTONE,
    priority: NotificationPriority.HIGH,
    title: 'Achievement Unlocked! 🏆',
    body: '{{milestoneMessage}}',
    actionUrl: 'zenith://achievements',
  },
  BREATHING_PROMPT: {
    type: NotificationType.BREATHING_PROMPT,
    priority: NotificationPriority.NORMAL,
    title: 'Time for a mindful moment',
    body: 'You\'ve been active for {{activeHours}} hours. Take 60 seconds to breathe.',
    actionUrl: 'zenith://breathing',
  },
  WEEKLY_REPORT: {
    type: NotificationType.WEEKLY_REPORT,
    priority: NotificationPriority.NORMAL,
    title: 'Your weekly progress is ready 📊',
    body: 'You saved {{timeSavedHours}} hours this week and maintained your streak!',
    actionUrl: 'zenith://insights/weekly',
  },
  TRIAL_ENDING: {
    type: NotificationType.SUBSCRIPTION,
    priority: NotificationPriority.HIGH,
    title: 'Trial ending in {{daysRemaining}} days',
    body: 'Upgrade to Premium to keep your unlimited access!',
    actionUrl: 'zenith://subscription/plans',
  },
  SUBSCRIPTION_RENEWED: {
    type: NotificationType.SUBSCRIPTION,
    priority: NotificationPriority.LOW,
    title: 'Subscription renewed ✓',
    body: 'Your Premium subscription has been renewed successfully',
    actionUrl: 'zenith://subscription',
  },
  APP_BLOCKED: {
    type: NotificationType.APP_REMINDER,
    priority: NotificationPriority.HIGH,
    title: '{{appName}} is blocked',
    body: 'Complete a breathing exercise to continue',
    actionUrl: 'zenith://breathing/barrier',
  },
} as const;