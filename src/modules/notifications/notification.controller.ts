// import {
//   Controller,
//   Get,
//   Post,
//   Put,
//   Delete,
//   Body,
//   Param,
//   Query,
//   UseGuards,
// } from '@nestjs/common';

// import { FcmService } from './fcm.service';
// import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
// import { CurrentUser } from '../../common/decorators/current-user.decorator';
// import { RegisterTokenDto } from './dto/register-token.dto';
// import { UpdatePreferencesDto } from './dto/update-preferences.dto';
// import { ScheduleNotificationDto } from './dto/schedule-notification.dto';
// import { SendNotificationDto } from './dto/send-notification.dto';
// import { TrackAnalyticsDto } from './dto/track-analytics.dto';

// @Controller('api/v1/notifications')
// @UseGuards(JwtAuthGuard)
// export class NotificationController {
//   constructor(
//     private readonly notificationService: NotificationService,
//     private readonly fcmService: FcmService,
//   ) {}

//   // ══════════════════════════════════════════════════════════════
//   // FCM TOKEN MANAGEMENT
//   // ══════════════════════════════════════════════════════════════

//   @Post('register')
//   async registerToken(
//     @CurrentUser('id') userId: string,
//     @Body() registerDto: RegisterTokenDto,
//   ) {
//     const token = await this.fcmService.registerToken(
//       userId,
//       registerDto.token,
//       registerDto.platform,
//       {
//         deviceId: registerDto.deviceId,
//         deviceName: registerDto.deviceName,
//         appVersion: registerDto.appVersion,
//       },
//     );

//     return {
//       tokenId: token.id,
//       registered: true,
//       expiresAt: null,
//     };
//   }

//   @Delete('token/:token')
//   async removeToken(@Param('token') token: string) {
//     await this.fcmService.removeToken(token);
//     return { removed: true };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // PREFERENCES
//   // ══════════════════════════════════════════════════════════════

//   @Get('preferences')
//   async getPreferences(@CurrentUser('id') userId: string) {
//     const preferences = await this.notificationService.getPreferences(userId);

//     return {
//       userId,
//       preferences: {
//         enableNotifications: preferences.enableNotifications,
//         enablePush: preferences.enablePush,
//         enableInApp: preferences.enableInApp,
//         categories: {
//           appReminders: preferences.appReminders,
//           taskGoals: preferences.taskGoals,
//           streakReminders: preferences.streakReminders,
//           mindfulPauses: preferences.mindfulPauses,
//           weeklyReports: preferences.weeklyReports,
//           motivationalMessages: preferences.motivationalMessages,
//         },
//         quietHours: {
//           enabled: preferences.quietHoursEnabled,
//           start: preferences.quietHoursStart,
//           end: preferences.quietHoursEnd,
//         },
//         frequency: {
//           maxDailyReminders: preferences.maxDailyReminders,
//           breathingPromptInterval: preferences.breathingPromptInterval,
//         },
//         sound: {
//           enabled: preferences.soundEnabled,
//           vibration: preferences.vibrationEnabled,
//         },
//       },
//     };
//   }

//   @Put('preferences')
//   async updatePreferences(
//     @CurrentUser('id') userId: string,
//     @Body() updateDto: UpdatePreferencesDto,
//   ) {
//     // Flatten the nested structure for Prisma
//     const flattenedDto: any = {
//       ...updateDto,
//     };

//     if (updateDto.categories) {
//       Object.assign(flattenedDto, updateDto.categories);
//       delete flattenedDto.categories;
//     }

//     if (updateDto.quietHours) {
//       flattenedDto.quietHoursEnabled = updateDto.quietHours.enabled;
//       flattenedDto.quietHoursStart = updateDto.quietHours.start;
//       flattenedDto.quietHoursEnd = updateDto.quietHours.end;
//       delete flattenedDto.quietHours;
//     }

//     return this.notificationService.updatePreferences(userId, flattenedDto);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // NOTIFICATION HISTORY
//   // ══════════════════════════════════════════════════════════════

//   @Get('history')
//   async getHistory(
//     @CurrentUser('id') userId: string,
//     @Query('limit') limit?: string,
//     @Query('offset') offset?: string,
//     @Query('type') type?: string,
//     @Query('status') status?: string,
//     @Query('unreadOnly') unreadOnly?: string,
//   ) {
//     return this.notificationService.getHistory(userId, {
//       limit: limit ? parseInt(limit, 10) : 20,
//       offset: offset ? parseInt(offset, 10) : 0,
//       type: type as any,
//       status: status as any,
//       unreadOnly: unreadOnly === 'true',
//     });
//   }

//   @Put(':notificationId/read')
//   async markAsRead(
//     @CurrentUser('id') userId: string,
//     @Param('notificationId') notificationId: string,
//   ) {
//     const notification = await this.notificationService.markAsRead(notificationId, userId);

//     return {
//       notificationId: notification.id,
//       isRead: notification.isRead,
//       readAt: notification.readAt,
//     };
//   }

//   @Put('read-all')
//   async markAllAsRead(@CurrentUser('id') userId: string) {
//     return this.notificationService.markAllAsRead(userId);
//   }

//   @Delete(':notificationId')
//   async deleteNotification(
//     @CurrentUser('id') userId: string,
//     @Param('notificationId') notificationId: string,
//   ) {
//     return this.notificationService.deleteNotification(notificationId, userId);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // SCHEDULED NOTIFICATIONS
//   // ══════════════════════════════════════════════════════════════

//   @Post('schedule')
//   async scheduleNotification(
//     @CurrentUser('id') userId: string,
//     @Body() scheduleDto: ScheduleNotificationDto,
//   ) {
//     return this.notificationService.scheduleNotification(userId, scheduleDto);
//   }

//   @Get('scheduled')
//   async getScheduled(@CurrentUser('id') userId: string) {
//     const scheduled = await this.notificationService.getScheduledNotifications(userId);

//     return { scheduled };
//   }

//   @Put('scheduled/:scheduledId/pause')
//   async pauseScheduled(
//     @CurrentUser('id') userId: string,
//     @Param('scheduledId') scheduledId: string,
//   ) {
//     return this.notificationService.pauseScheduledNotification(scheduledId, userId);
//   }

//   @Put('scheduled/:scheduledId/resume')
//   async resumeScheduled(
//     @CurrentUser('id') userId: string,
//     @Param('scheduledId') scheduledId: string,
//   ) {
//     return this.notificationService.resumeScheduledNotification(scheduledId, userId);
//   }

//   @Delete('scheduled/:scheduledId')
//   async deleteScheduled(
//     @CurrentUser('id') userId: string,
//     @Param('scheduledId') scheduledId: string,
//   ) {
//     return this.notificationService.deleteScheduledNotification(scheduledId, userId);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // ANNOUNCEMENTS
//   // ══════════════════════════════════════════════════════════════

//   @Get('announcements')
//   async getAnnouncements(
//     @CurrentUser('id') userId: string,
//     @CurrentUser('isPremium') isPremium: boolean,
//     @Query('platform') platform?: string,
//   ) {
//     const userPlan = isPremium ? 'PREMIUM' : 'FREE';
//     const announcements = await this.notificationService.getAnnouncements(
//       userId,
//       userPlan,
//       platform,
//     );

//     return { announcements };
//   }

//   @Post('announcements/:announcementId/dismiss')
//   async dismissAnnouncement(
//     @CurrentUser('id') userId: string,
//     @Param('announcementId') announcementId: string,
//   ) {
//     return this.notificationService.dismissAnnouncement(announcementId, userId);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // ANALYTICS TRACKING
//   // ══════════════════════════════════════════════════════════════

//   @Post('analytics/track')
//   async trackAnalytics(@Body() trackDto: TrackAnalyticsDto) {
//     return this.notificationService.trackEvent(
//       trackDto.notificationId,
//       trackDto.event,
//       trackDto.metadata,
//     );
//   }

//   @Get('analytics')
//   async getAnalytics(
//     @CurrentUser('id') userId: string,
//     @Query('period') period: 'day' | 'week' | 'month' = 'week',
//     @Query('type') type?: string,
//   ) {
//     return this.notificationService.getAnalytics(userId, period, type as any);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // SEND TEST NOTIFICATION (Development)
//   // ══════════════════════════════════════════════════════════════

//   @Post('test')
//   async sendTest(
//     @CurrentUser('id') userId: string,
//     @Body() sendDto: SendNotificationDto,
//   ) {
//     return this.notificationService.sendNotification(userId, sendDto);
//   }
// }

// // ══════════════════════════════════════════════════════════════
// // STEP 18: NOTIFICATION SCHEDULER
// // ══════════════════════════════════════════════════════════════

// // File: src/modules/notification/scheduler.service.ts

// import { Injectable } from '@nestjs/common';
// import { Cron, CronExpression } from '@nestjs/schedule';
// import { PrismaService } from '../../prisma/prisma.service';
// import { NotificationService } from './notification.service';
// import { DateHelper } from '../../common/helpers/date.helper';
// import { NOTIFICATION_TEMPLATES } from 'src/common/constants/feature-access.constants';

// @Injectable()
// export class NotificationSchedulerService {
//   constructor(
//     private prisma: PrismaService,
//     private notificationService: NotificationService,
//   ) {}

//   // ══════════════════════════════════════════════════════════════
//   // PROCESS SCHEDULED NOTIFICATIONS (Every minute)
//   // ══════════════════════════════════════════════════════════════

//   @Cron(CronExpression.EVERY_MINUTE)
//   async processScheduledNotifications() {
//     const now = new Date();

//     // Find notifications due to be sent
//     const scheduled = await this.prisma.scheduledNotification.findMany({
//       where: {
//         isActive: true,
//         isPaused: false,
//         nextRunAt: { lte: now },
//       },
//       include: {
//         user: {
//           select: {
//             id: true,
//             streakDays: true,
//           },
//         },
//       },
//     });

//     for (const item of scheduled) {
//       try {
//         // Get template
//         const template = await this.getTemplate(item.templateKey);
        
//         // Build notification
//         const notification = {
//           type: item.type,
//           title: item.customTitle || template.title,
//           body: item.customBody || template.body,
//           priority: template.priority,
//           actionUrl: template.actionUrl,
//         };

//         // Send notification
//         await this.notificationService.sendNotification(
//           item.userId,
//           notification,
//           this.getTemplateVariables(item),
//         );

//         // Update last run and calculate next run
//         const nextRunAt = this.calculateNextRun(item);

//         await this.prisma.scheduledNotification.update({
//           where: { id: item.id },
//           data: {
//             lastRunAt: now,
//             nextRunAt: item.isRecurring ? nextRunAt : null,
//             isActive: item.isRecurring, // Deactivate one-time notifications
//           },
//         });
//       } catch (error) {
//         console.error('Failed to process scheduled notification:', error);
//       }
//     }

//     console.log(`Processed ${scheduled.length} scheduled notifications`);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // SEND DAILY TASK REMINDERS (Every day at 9 AM)
//   // ══════════════════════════════════════════════════════════════

//   @Cron('0 9 * * *') // 9:00 AM daily
//   async sendDailyTaskReminders() {
//     const today = DateHelper.startOfDay(new Date());

//     // Find users with incomplete tasks
//     const usersWithIncompleteTasks = await this.prisma.user.findMany({
//       where: {
//         isActive: true,
//         tasks: {
//           some: {
//             date: today,
//             isCompleted: false,
//             isEnabled: true,
//           },
//         },
//       },
//       select: {
//         id: true,
//         tasks: {
//           where: {
//             date: today,
//             isEnabled: true,
//           },
//         },
//       },
//     });

//     for (const user of usersWithIncompleteTasks) {
//       const incompleteTasks = user.tasks.filter(t => !t.isCompleted);
      
//       if (incompleteTasks.length > 0) {
//         await this.notificationService.sendTaskReminder(
//           user.id,
//           incompleteTasks.length,
//         );
//       }
//     }

//     console.log(`Sent task reminders to ${usersWithIncompleteTasks.length} users`);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // SEND STREAK REMINDERS (Every evening at 8 PM)
//   // ══════════════════════════════════════════════════════════════

//   @Cron('0 20 * * *') // 8:00 PM daily
//   async sendStreakReminders() {
//     const today = DateHelper.startOfDay(new Date());

//     // Find users with active streaks who haven't completed tasks today
//     const usersAtRisk = await this.prisma.user.findMany({
//       where: {
//         isActive: true,
//         streakDays: { gt: 0 },
//         tasks: {
//           none: {
//             date: today,
//             isCompleted: true,
//           },
//         },
//       },
//       select: {
//         id: true,
//         streakDays: true,
//       },
//     });

//     for (const user of usersAtRisk) {
//       await this.notificationService.sendStreakReminder(
//         user.id,
//         user.streakDays,
//       );
//     }

//     console.log(`Sent streak reminders to ${usersAtRisk.length} users`);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // SEND WEEKLY REPORTS (Every Sunday at 8 PM)
//   // ══════════════════════════════════════════════════════════════

//   @Cron('0 20 * * 0') // Sundays at 8:00 PM
//   async sendWeeklyReports() {
//     const weekStart = DateHelper.startOfWeek(new Date());
//     const weekEnd = DateHelper.endOfWeek(new Date());

//     // Get all active users
//     const users = await this.prisma.user.findMany({
//       where: {
//         isActive: true,
//       },
//       select: {
//         id: true,
//         dailyStats: {
//           where: {
//             date: {
//               gte: weekStart,
//               lte: weekEnd,
//             },
//           },
//         },
//       },
//     });

//     for (const user of users) {
//       // Calculate total time saved this week
//       const totalTimeSaved = user.dailyStats.reduce(
//         (sum, stat) => sum + stat.totalFocusTime,
//         0,
//       );

//       const timeSavedHours = Math.round(totalTimeSaved / 3600 * 10) / 10;

//       await this.notificationService.sendWeeklyReport(
//         user.id,
//         timeSavedHours,
//       );
//     }

//     console.log(`Sent weekly reports to ${users.length} users`);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // CHECK FOR TRIAL ENDING (Every day at 10 AM)
//   // ══════════════════════════════════════════════════════════════

//   @Cron('0 10 * * *') // 10:00 AM daily
//   async checkTrialEnding() {
//     const twoDaysFromNow = DateHelper.addDays(new Date(), 2);

//     // Find users whose trial ends in 2 days
//     const trialEndingUsers = await this.prisma.subscription.findMany({
//       where: {
//         status: 'TRIAL',
//         trialEndsAt: {
//           gte: new Date(),
//           lte: twoDaysFromNow,
//         },
//       },
//       include: {
//         user: true,
//       },
//     });

//     for (const subscription of trialEndingUsers) {
//       const daysRemaining = DateHelper.daysDifference(
//         subscription.trialEndsAt!,
//         new Date(),
//       );

//       await this.notificationService.sendNotification(
//         subscription.userId,
//         {
//           type: 'SUBSCRIPTION' as any,
//           title: `Trial ending in ${daysRemaining} days`,
//           body: 'Upgrade to Premium to keep your unlimited access!',
//           priority: 'HIGH' as any,
//           actionUrl: 'zenith://subscription/plans',
//         },
//       );
//     }

//     console.log(`Sent trial ending reminders to ${trialEndingUsers.length} users`);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // HELPER METHODS
//   // ══════════════════════════════════════════════════════════════

//   private async getTemplate(templateKey: string) {
//     const template = await this.prisma.notificationTemplate.findUnique({
//       where: { key: templateKey },
//     });

//     if (!template) {
//       // Fallback to hardcoded templates
//       return (NOTIFICATION_TEMPLATES as any)[templateKey] || {
//         title: 'Notification',
//         body: 'You have a notification',
//         priority: 'NORMAL',
//       };
//     }

//     return template;
//   }

//   private getTemplateVariables(scheduled: any) {
//     return {
//       userName: scheduled.user?.name || 'there',
//       streakDays: scheduled.user?.streakDays || 0,
//     };
//   }

//   private calculateNextRun(scheduled: any): Date {
//     if (!scheduled.isRecurring) {
//       return scheduled.nextRunAt;
//     }

//     const [hours, minutes] = scheduled.timeOfDay.split(':').map(Number);
//     let nextRun = DateHelper.addDays(new Date(), 1);
//     nextRun.setHours(hours, minutes, 0, 0);

//     // If specific days of week
//     if (scheduled.daysOfWeek && scheduled.daysOfWeek.length > 0) {
//       while (!scheduled.daysOfWeek.includes(nextRun.getDay())) {
//         nextRun = DateHelper.addDays(nextRun, 1);
//       }
//     }

//     return nextRun;
//   }
// }