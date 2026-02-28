import { ForbiddenException } from '@nestjs/common';

export class FreemiumLimitException extends ForbiddenException {
  constructor(
    code: string,
    currentUsage: number,
    limit: number,
    upgradeMessage?: string,
  ) {
    super({
      code,
      message: FreemiumLimitException.getMessage(code),
      data: {
        allowed: false,
        currentUsage,
        limit,
        upgradeRequired: true,
        upgradeUrl: 'zenith://subscription/plans',
        upgradeMessage: upgradeMessage || FreemiumLimitException.getUpgradeMessage(code),
      },
    });
  }

  private static getMessage(code: string): string {
    const messages: Record<string, string> = {
      RESTRICTED_APPS_LIMIT: 'You\'ve reached the limit of 3 restricted apps',
      TASKS_LIMIT: 'You\'ve reached the limit of 50 tasks',
      CUSTOM_TASKS_PREMIUM: 'Custom tasks are a Premium feature',
      ADVANCED_ANALYTICS_PREMIUM: 'Advanced analytics are available in Premium',
      BREATHING_LIBRARY_PREMIUM: 'Full breathing library is a Premium feature',
      EXPORT_PREMIUM: 'Data export is a Premium feature',
    };
    return messages[code] || 'This feature requires Premium';
  }

  private static getUpgradeMessage(code: string): string {
    const messages: Record<string, string> = {
      RESTRICTED_APPS_LIMIT: 'Upgrade to Premium to block unlimited apps! 🚀',
      TASKS_LIMIT: 'Get unlimited tasks with Premium! ⚡',
      CUSTOM_TASKS_PREMIUM: 'Create unlimited custom tasks with Premium! ⚡',
      ADVANCED_ANALYTICS_PREMIUM: 'Get deep insights with Premium analytics!',
      BREATHING_LIBRARY_PREMIUM: 'Access 20+ breathing exercises with Premium!',
      EXPORT_PREMIUM: 'Export your data anytime with Premium! ',
    };
    return messages[code] || 'Unlock this feature with Premium!';
  }
}