import { NotificationType, NotificationPriority } from '@prisma/client';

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
  WEEKLY_REPORT: {
    type: NotificationType.WEEKLY_REPORT,
    priority: NotificationPriority.NORMAL,
    title: 'Your weekly progress 📊',
    body: 'You saved {{timeSavedHours}} hours this week!',
    actionUrl: 'zenith://insights/weekly',
  },
  TRIAL_ENDING: {
    type: NotificationType.SUBSCRIPTION,
    priority: NotificationPriority.HIGH,
    title: 'Trial ending in {{daysRemaining}} days',
    body: 'Upgrade to Premium to keep unlimited access!',
    actionUrl: 'zenith://subscription/plans',
  },
} as const;