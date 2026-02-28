// // ══════════════════════════════════════════════════════════════
// // ULTIMATE FIXED NOTIFICATION SERVICE
// // ══════════════════════════════════════════════════════════════
// // File: src/modules/notification/notification.service.ts

// import { Injectable } from '@nestjs/common';
// import { PrismaService } from '../../prisma/prisma.service';
// import { FcmService } from './fcm.service';
// import { 
//   NotificationType, 
//   NotificationPriority, 
//   NotificationChannel, 
//   NotificationStatus 
// } from '@prisma/client';
// import { UpdatePreferencesDto } from './dto/update-preferences.dto';
// import { ScheduleNotificationDto } from './dto/schedule-notification.dto';
// import { SendNotificationDto } from './dto/send-notification.dto';
// import { DateHelper } from '../../common/helpers/date.helper';
// import { replaceTemplateVars } from '../../common/helpers/template.helper';
// import { NOTIFICATION_TEMPLATES } from 'src/common/constants/feature-access.constants';
// // FIX: Import from correct path


// @Injectable()
// export class NotificationService {
//   constructor(
//     private prisma: PrismaService,
//     private fcmService: FcmService,
//   ) {}

//   // ══════════════════════════════════════════════════════════════
//   // SEND NOTIFICATION
//   // ══════════════════════════════════════════════════════════════

//   async sendNotification(
//     userId: string,
//     notificationDto: SendNotificationDto,
//     variables?: Record<string, any>,
//   ) {
//     const canSend = await this.shouldSendNotification(userId, notificationDto.type);
//     if (!canSend.allowed) {
//       return {
//         sent: false,
//         reason: canSend.reason,
//       };
//     }

//     const title = variables 
//       ? replaceTemplateVars(notificationDto.title, variables)
//       : notificationDto.title;
    
//     const body = variables
//       ? replaceTemplateVars(notificationDto.body, variables)
//       : notificationDto.body;

//     const notification = await this.prisma.notification.create({
//       data: {
//         userId,
//         type: notificationDto.type,
//         title,
//         body,
//         imageUrl: notificationDto.imageUrl,
//         channel: NotificationChannel.BOTH,
//         priority: notificationDto.priority || NotificationPriority.NORMAL,
//         status: NotificationStatus.SCHEDULED,
//         actionUrl: notificationDto.actionUrl,
//         actionType: notificationDto.actionType,
//         actionData: notificationDto.actionData as any,
//         scheduledFor: new Date(),
//       },
//     });

//     const prefs = await this.getPreferences(userId);
//     if (prefs.enablePush) {
//       try {
//         const fcmResult = await this.fcmService.sendToUser(userId, {
//           title,
//           body,
//           imageUrl: notificationDto.imageUrl,
//           priority: notificationDto.priority || NotificationPriority.NORMAL,
//           actionUrl: notificationDto.actionUrl,
//           actionType: notificationDto.actionType,
//           actionData: notificationDto.actionData,
//           notificationId: notification.id,
//           type: notificationDto.type,
//         });

//         await this.prisma.notification.update({
//           where: { id: notification.id },
//           data: {
//             status: fcmResult.success > 0 ? NotificationStatus.SENT : NotificationStatus.FAILED,
//             sentAt: new Date(),
//             fcmMessageId: fcmResult.fcmMessageIds[0],
//           },
//         });

//         return {
//           sent: true,
//           notificationId: notification.id,
//           fcmResult,
//         };
//       } catch (error: any) {
//         console.error('FCM send failed:', error);
        
//         await this.prisma.notification.update({
//           where: { id: notification.id },
//           data: {
//             status: NotificationStatus.FAILED,
//             errorMessage: error.message,
//           },
//         });

//         return {
//           sent: false,
//           error: error.message,
//         };
//       }
//     }

//     return {
//       sent: true,
//       notificationId: notification.id,
//       channel: 'in-app',
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // QUICK SEND METHODS (Using Templates)
//   // ══════════════════════════════════════════════════════════════

//   async sendTaskReminder(userId: string, tasksRemaining: number) {
//     const template = NOTIFICATION_TEMPLATES.TASK_REMINDER;
    
//     return this.sendNotification(
//       userId,
//       {
//         type: template.type,
//         title: template.title,
//         body: template.body,
//         priority: template.priority,
//         actionUrl: template.actionUrl,
//       },
//       { tasksRemaining },
//     );
//   }

//   async sendStreakReminder(userId: string, streakDays: number) {
//     const template = NOTIFICATION_TEMPLATES.STREAK_REMINDER;
    
//     return this.sendNotification(
//       userId,
//       {
//         type: template.type,
//         title: template.title,
//         body: template.body,
//         priority: template.priority,
//         actionUrl: template.actionUrl,
//       },
//       { streakDays },
//     );
//   }

//   async sendTaskCompletion(userId: string, tasksCompleted: number) {
//     const template = NOTIFICATION_TEMPLATES.TASK_COMPLETION;
    
//     return this.sendNotification(
//       userId,
//       {
//         type: template.type,
//         title: template.title,
//         body: template.body,
//         priority: template.priority,
//         actionUrl: template.actionUrl,
//       },
//       { tasksCompleted },
//     );
//   }

//   async sendMilestone(userId: string, milestoneMessage: string) {
//     const template = NOTIFICATION_TEMPLATES.MILESTONE;
    
//     return this.sendNotification(
//       userId,
//       {
//         type: template.type,
//         title: template.title,
//         body: template.body,
//         priority: template.priority,
//         actionUrl: template.actionUrl,
//       },
//       { milestoneMessage },
//     );
//   }

//   async sendWeeklyReport(userId: string, timeSavedHours: number) {
//     const template = NOTIFICATION_TEMPLATES.WEEKLY_REPORT;
    
//     return this.sendNotification(
//       userId,
//       {
//         type: template.type,
//         title: template.title,
//         body: template.body,
//         priority: template.priority,
//         actionUrl: template.actionUrl,
//       },
//       { timeSavedHours },
//     );
//   }

//   // ══════════════════════════════════════════════════════════════
//   // PREFERENCE MANAGEMENT
//   // ══════════════════════════════════════════════════════════════

//   async getPreferences(userId: string) {
//     let prefs = await this.prisma.notificationPreference.findUnique({
//       where: { userId },
//     });

//     if (!prefs) {
//       prefs = await this.prisma.notificationPreference.create({
//         data: {
//           userId,
//           enableNotifications: true,
//           enablePush: true,
//           enableInApp: true,
//           appReminders: true,
//           taskGoals: true,
//           streakReminders: true,
//           mindfulPauses: true,
//           weeklyReports: true,
//           motivationalMessages: true,
//         },
//       });
//     }

//     return prefs;
//   }

//   async updatePreferences(userId: string, updateDto: UpdatePreferencesDto) {
//     const prefs = await this.prisma.notificationPreference.upsert({
//       where: { userId },
//       create: {
//         userId,
//         ...updateDto,
//       },
//       update: updateDto,
//     });

//     return {
//       updated: true,
//       preferences: prefs,
//     };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NOTIFICATION HISTORY
//   // ══════════════════════════════════════════════════════════════

//   async getHistory(
//     userId: string,
//     options: {
//       limit?: number;
//       offset?: number;
//       type?: NotificationType;
//       status?: NotificationStatus;
//       unreadOnly?: boolean;
//     } = {},
//   ) {
//     const { limit = 20, offset = 0, type, status, unreadOnly } = options;
    
//     const where: any = { userId };
//     if (type) where.type = type;
//     if (status) where.status = status;
//     if (unreadOnly) where.isRead = false;

//     const [notifications, total, unreadCount] = await Promise.all([
//       this.prisma.notification.findMany({
//         where,
//         orderBy: { createdAt: 'desc' },
//         take: limit,
//         skip: offset,
//       }),
//       this.prisma.notification.count({ where }),
//       this.prisma.notification.count({
//         where: { userId, isRead: false },
//       }),
//     ]);

//     return {
//       notifications,
//       pagination: {
//         total,
//         limit,
//         offset,
//         hasMore: offset + limit < total,
//         unreadCount,
//       },
//     };
//   }

//   async markAsRead(notificationId: string, userId: string) {
//     return this.prisma.notification.update({
//       where: {
//         id: notificationId,
//         userId,
//       },
//       data: {
//         isRead: true,
//         readAt: new Date(),
//       },
//     });
//   }

//   async markAllAsRead(userId: string) {
//     const result = await this.prisma.notification.updateMany({
//       where: {
//         userId,
//         isRead: false,
//       },
//       data: {
//         isRead: true,
//         readAt: new Date(),
//       },
//     });

//     return {
//       markedAsRead: result.count,
//       timestamp: new Date(),
//     };
//   }

//   async deleteNotification(notificationId: string, userId: string) {
//     await this.prisma.notification.delete({
//       where: {
//         id: notificationId,
//         userId,
//       },
//     });

//     return { deleted: true };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // SCHEDULED NOTIFICATIONS
//   // ══════════════════════════════════════════════════════════════

//   async scheduleNotification(userId: string, scheduleDto: ScheduleNotificationDto) {
//     const nextRunAt = this.calculateNextRun(
//       scheduleDto.timeOfDay,
//       scheduleDto.daysOfWeek,
//       scheduleDto.timezone || 'UTC',
//     );

//     const scheduled = await this.prisma.scheduledNotification.create({
//       data: {
//         userId,
//         templateKey: scheduleDto.templateKey,
//         type: scheduleDto.type,
//         isRecurring: scheduleDto.isRecurring,
//         frequency: scheduleDto.frequency,
//         daysOfWeek: scheduleDto.daysOfWeek || [],
//         timeOfDay: scheduleDto.timeOfDay,
//         timezone: scheduleDto.timezone || 'UTC',
//         nextRunAt,
//         customTitle: scheduleDto.customTitle,
//         customBody: scheduleDto.customBody,
//       },
//     });

//     return {
//       scheduledId: scheduled.id,
//       nextRunAt: scheduled.nextRunAt,
//       isActive: scheduled.isActive,
//     };
//   }

//   async getScheduledNotifications(userId: string) {
//     return this.prisma.scheduledNotification.findMany({
//       where: { userId },
//       orderBy: { nextRunAt: 'asc' },
//     });
//   }

//   async pauseScheduledNotification(scheduledId: string, userId: string) {
//     const updated = await this.prisma.scheduledNotification.update({
//       where: {
//         id: scheduledId,
//         userId,
//       },
//       data: {
//         isPaused: true,
//       },
//     });

//     return {
//       scheduledId: updated.id,
//       isPaused: updated.isPaused,
//     };
//   }

//   async resumeScheduledNotification(scheduledId: string, userId: string) {
//     const updated = await this.prisma.scheduledNotification.update({
//       where: {
//         id: scheduledId,
//         userId,
//       },
//       data: {
//         isPaused: false,
//       },
//     });

//     return {
//       scheduledId: updated.id,
//       isPaused: updated.isPaused,
//     };
//   }

//   async deleteScheduledNotification(scheduledId: string, userId: string) {
//     await this.prisma.scheduledNotification.delete({
//       where: {
//         id: scheduledId,
//         userId,
//       },
//     });

//     return { deleted: true };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // HELPER METHODS
//   // ══════════════════════════════════════════════════════════════

//   private async shouldSendNotification(
//     userId: string,
//     type: NotificationType,
//   ): Promise<{ allowed: boolean; reason?: string }> {
//     const prefs = await this.getPreferences(userId);

//     if (!prefs.enableNotifications) {
//       return { allowed: false, reason: 'Notifications disabled' };
//     }

//     const typeMapping: Record<string, keyof typeof prefs> = {
//       APP_REMINDER: 'appReminders',
//       TASK_REMINDER: 'taskGoals',
//       STREAK_REMINDER: 'streakReminders',
//       MINDFUL_PAUSE: 'mindfulPauses',
//       WEEKLY_REPORT: 'weeklyReports',
//       TASK_COMPLETION: 'taskGoals',
//       MILESTONE: 'motivationalMessages',
//       BREATHING_PROMPT: 'mindfulPauses',
//     };

//     const prefKey = typeMapping[type];
//     if (prefKey && !prefs[prefKey]) {
//       return { allowed: false, reason: `${type} notifications disabled` };
//     }

//     if (prefs.quietHoursEnabled && prefs.quietHoursStart && prefs.quietHoursEnd) {
//       const isQuietHours = DateHelper.isInQuietHours(
//         new Date(),
//         prefs.quietHoursStart,
//         prefs.quietHoursEnd,
//         'UTC',
//       );

//       if (isQuietHours) {
//         return { allowed: false, reason: 'Quiet hours active' };
//       }
//     }

//     const todayStart = DateHelper.startOfDay(new Date());
//     const todayCount = await this.prisma.notification.count({
//       where: {
//         userId,
//         createdAt: { gte: todayStart },
//       },
//     });

//     if (todayCount >= prefs.maxDailyReminders) {
//       return { allowed: false, reason: 'Daily limit reached' };
//     }

//     return { allowed: true };
//   }

//   private calculateNextRun(
//     timeOfDay: string,
//     daysOfWeek?: number[],
//     timezone: string = 'UTC',
//   ): Date {
//     const [hours, minutes] = timeOfDay.split(':').map(Number);
//     const now = new Date();
//     let nextRun = new Date(now);
    
//     nextRun.setHours(hours, minutes, 0, 0);

//     if (nextRun <= now) {
//       nextRun = DateHelper.addDays(nextRun, 1);
//     }

//     if (daysOfWeek && daysOfWeek.length > 0) {
//       while (!daysOfWeek.includes(nextRun.getDay())) {
//         nextRun = DateHelper.addDays(nextRun, 1);
//       }
//     }

//     return nextRun;
//   }

//   // ══════════════════════════════════════════════════════════════
//   // ANALYTICS
//   // ══════════════════════════════════════════════════════════════

//   async trackEvent(
//     notificationId: string,
//     event: 'DELIVERED' | 'OPENED' | 'DISMISSED',
//     metadata?: any,
//   ) {
//     const updateData: any = {};

//     switch (event) {
//       case 'DELIVERED':
//         updateData.status = NotificationStatus.DELIVERED;
//         updateData.deliveredAt = new Date();
//         break;
//       case 'OPENED':
//         updateData.status = NotificationStatus.OPENED;
//         updateData.openedAt = new Date();
//         updateData.isRead = true;
//         updateData.readAt = new Date();
//         break;
//       case 'DISMISSED':
//         updateData.status = NotificationStatus.DISMISSED;
//         updateData.isRead = true;
//         updateData.readAt = new Date();
//         break;
//     }

//     await this.prisma.notification.update({
//       where: { id: notificationId },
//       data: updateData,
//     });

//     return { tracked: true };
//   }

//   async getAnalytics(
//     userId: string,
//     period: 'day' | 'week' | 'month' = 'week',
//     type?: NotificationType,
//   ) {
//     const startDate = this.getStartDateForPeriod(period);
    
//     const where: any = {
//       userId,
//       createdAt: { gte: startDate },
//     };

//     if (type) {
//       where.type = type;
//     }

//     const notifications = await this.prisma.notification.findMany({
//       where,
//     });

//     const summary: any = {
//       sent: notifications.filter(n => n.status !== NotificationStatus.FAILED).length,
//       delivered: notifications.filter(n => 
//         [NotificationStatus.DELIVERED, NotificationStatus.OPENED].includes(n.status)
//       ).length,
//       opened: notifications.filter(n => n.status === NotificationStatus.OPENED).length,
//       dismissed: notifications.filter(n => n.status === NotificationStatus.DISMISSED).length,
//     };

//     summary.deliveryRate = summary.sent > 0 
//       ? (summary.delivered / summary.sent) * 100 
//       : 0;
    
//     summary.openRate = summary.delivered > 0 
//       ? (summary.opened / summary.delivered) * 100 
//       : 0;

//     const byType = this.groupByType(notifications);

//     return {
//       period,
//       summary,
//       byType,
//     };0
//   }

//   private groupByType(notifications: any[]) {
//     const grouped = notifications.reduce((acc, notif) => {
//       if (!acc[notif.type]) {
//         acc[notif.type] = {
//           type: notif.type,
//           sent: 0,
//           delivered: 0,
//           opened: 0,
//         };
//       }

//       acc[notif.type].sent++;
      
//       if ([NotificationStatus.DELIVERED, NotificationStatus.OPENED].includes(notif.status)) {
//         acc[notif.type].delivered++;
//       }
      
//       if (notif.status === NotificationStatus.OPENED) {
//         acc[notif.type].opened++;
//       }

//       return acc;
//     }, {});

//     return Object.values(grouped).map((item: any) => ({
//       ...item,
//       openRate: item.delivered > 0 ? (item.opened / item.delivered) * 100 : 0,
//     }));
//   }

//   private getStartDateForPeriod(period: string): Date {
//     const now = new Date();
    
//     switch (period) {
//       case 'day':
//         return DateHelper.startOfDay(now);
//       case 'week':
//         return DateHelper.startOfWeek(now);
//       case 'month':
//         return new Date(now.getFullYear(), now.getMonth(), 1);
//       default:
//         return DateHelper.startOfWeek(now);
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // IN-APP ANNOUNCEMENTS
//   // ══════════════════════════════════════════════════════════════

//   async getAnnouncements(userId: string, userPlan: string, platform?: string) {
//     const now = new Date();

//     const dismissals = await this.prisma.announcementDismissal.findMany({
//       where: { userId },
//       select: { announcementId: true },
//     });

//     const dismissedIds = dismissals.map(d => d.announcementId);

//     const announcements = await this.prisma.inAppAnnouncement.findMany({
//       where: {
//         isActive: true,
//         startDate: { lte: now },
//         OR: [
//           { endDate: null },
//           { endDate: { gte: now } },
//         ],
//         id: {
//           notIn: dismissedIds,
//         },
//         ...(platform && { 
//           OR: [
//             { targetPlatform: platform },
//             { targetPlatform: null },
//           ],
//         }),
//       },
//       orderBy: {
//         priority: 'desc',
//       },
//     });

//     return announcements.filter(a => {
//       if (a.targetAudience === 'ALL') return true;
//       if (a.targetAudience === 'FREE' && userPlan === 'FREE') return true;
//       if (a.targetAudience === 'PREMIUM' && userPlan !== 'FREE') return true;
//       return false;
//     });
//   }

//   async dismissAnnouncement(announcementId: string, userId: string) {
//     await this.prisma.announcementDismissal.create({
//       data: {
//         userId,
//         announcementId,
//       },
//     });

//     await this.prisma.inAppAnnouncement.update({
//       where: { id: announcementId },
//       data: {
//         viewCount: { increment: 1 },
//       },
//     });

//     return {
//       dismissed: true,
//       dismissedAt: new Date(),
//     };
//   }
// }