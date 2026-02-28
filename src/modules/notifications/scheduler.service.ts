// // ══════════════════════════════════════════════════════════════
// // ULTIMATE FIXED NOTIFICATION SCHEDULER SERVICE
// // ══════════════════════════════════════════════════════════════
// // File: src/modules/notification/scheduler.service.ts

// import { Injectable } from '@nestjs/common';
// import { Cron, CronExpression } from '@nestjs/schedule';
// import { PrismaService } from '../../prisma/prisma.service';
// import { NotificationService } from './notification.service';
// import { DateHelper } from '../../common/helpers/date.helper';
// import { NotificationType, NotificationPriority } from '@prisma/client';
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
//             name: true,
//             streakDays: true,
//           },
//         },
//       },
//     });

//     for (const item of scheduled) {
//       try {
//         const template = this.getTemplateByKey(item.templateKey);
        
//         const notification = {
//           type: item.type,
//           title: item.customTitle || template.title,
//           body: item.customBody || template.body,
//           priority: template.priority,
//           actionUrl: template.actionUrl,
//         };

//         await this.notificationService.sendNotification(
//           item.userId,
//           notification,
//           this.getTemplateVariables(item),
//         );

//         const nextRunAt = this.calculateNextRun(item);

//         await this.prisma.scheduledNotification.update({
//           where: { id: item.id },
//           data: {
//             lastRunAt: now,
//             nextRunAt: item.isRecurring ? nextRunAt : null,
//             isActive: item.isRecurring,
//           },
//         });
//       } catch (error) {
//         console.error('Failed to process scheduled notification:', error);
//       }
//     }

//     if (scheduled.length > 0) {
//       console.log(`Processed ${scheduled.length} scheduled notifications`);
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // SEND DAILY TASK REMINDERS (Every day at 9 AM)
//   // ══════════════════════════════════════════════════════════════

//   @Cron('0 9 * * *')
//   async sendDailyTaskReminders() {
//     const today = DateHelper.startOfDay(new Date());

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

//   @Cron('0 20 * * *')
//   async sendStreakReminders() {
//     const today = DateHelper.startOfDay(new Date());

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

//   @Cron('0 20 * * 0')
//   async sendWeeklyReports() {
//     const weekStart = DateHelper.startOfWeek(new Date());
//     const weekEnd = DateHelper.endOfWeek(new Date());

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
//       const totalTimeSaved = user.dailyStats.reduce(
//         (sum, stat) => sum + stat.totalFocusTime,
//         0,
//       );

//       const timeSavedHours = Math.round(totalTimeSaved / 3600 * 10) / 10;

//       if (timeSavedHours > 0) {
//         await this.notificationService.sendWeeklyReport(
//           user.id,
//           timeSavedHours,
//         );
//       }
//     }

//     console.log(`Sent weekly reports to ${users.length} users`);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // CHECK FOR TRIAL ENDING (Every day at 10 AM)
//   // ══════════════════════════════════════════════════════════════

//   @Cron('0 10 * * *')
//   async checkTrialEnding() {
//     const twoDaysFromNow = DateHelper.addDays(new Date(), 2);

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

//       const template = NOTIFICATION_TEMPLATES.TRIAL_ENDING;

//       await this.notificationService.sendNotification(
//         subscription.userId,
//         {
//           type: NotificationType.SUBSCRIPTION,
//           title: template.title,
//           body: template.body,
//           priority: NotificationPriority.HIGH,
//           actionUrl: template.actionUrl,
//         },
//         { daysRemaining },
//       );
//     }

//     console.log(`Sent trial ending reminders to ${trialEndingUsers.length} users`);
//   }

//   // ══════════════════════════════════════════════════════════════
//   // HELPER METHODS
//   // ══════════════════════════════════════════════════════════════

//   private getTemplateByKey(templateKey: string) {
//     const template = (NOTIFICATION_TEMPLATES as any)[templateKey];
    
//     if (!template) {
//       return {
//         type: NotificationType.SYSTEM,
//         title: 'Notification',
//         body: 'You have a notification',
//         priority: NotificationPriority.NORMAL,
//         actionUrl: 'zenith://home',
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

//     if (scheduled.daysOfWeek && scheduled.daysOfWeek.length > 0) {
//       while (!scheduled.daysOfWeek.includes(nextRun.getDay())) {
//         nextRun = DateHelper.addDays(nextRun, 1);
//       }
//     }

//     return nextRun;
//   }
// }