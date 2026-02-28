// // ══════════════════════════════════════════════════════════════
// // FIXED FCM SERVICE
// // ══════════════════════════════════════════════════════════════
// // File: src/modules/notification/fcm.service.ts

// import { Injectable, OnModuleInit } from '@nestjs/common';
// import { ConfigService } from '@nestjs/config';
// import * as admin from 'firebase-admin';
// import { PrismaService } from '../../prisma/prisma.service';
// import { NotificationPriority, NotificationChannel } from '@prisma/client';

// // FIX: Define Firebase-compatible priority type
// type AndroidPriority = 'default' | 'high' | 'min' | 'low' | 'max';

// @Injectable()
// export class FcmService implements OnModuleInit {
//   private firebaseApp: admin.app.App;

//   constructor(
//     private configService: ConfigService,
//     private prisma: PrismaService,
//   ) {}

//   onModuleInit() {
//     this.initializeFirebase();
//   }

//   private initializeFirebase() {
//     if (admin.apps.length > 0) {
//       this.firebaseApp = admin.apps[0]!;
//       return;
//     }

//     this.firebaseApp = admin.initializeApp({
//       credential: admin.credential.cert({
//         projectId: this.configService.get('FIREBASE_PROJECT_ID'),
//         privateKey: this.configService.get('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n'),
//         clientEmail: this.configService.get('FIREBASE_CLIENT_EMAIL'),
//       }),
//     });
//   }

//   // ══════════════════════════════════════════════════════════════
//   // SEND NOTIFICATION
//   // ══════════════════════════════════════════════════════════════

//   async sendToUser(
//     userId: string,
//     notification: {
//       title: string;
//       body: string;
//       imageUrl?: string;
//       priority: NotificationPriority;
//       actionUrl?: string;
//       actionType?: string;
//       actionData?: any;
//       notificationId?: string;
//       type: string;
//     },
//   ): Promise<{ success: number; failure: number; fcmMessageIds: string[] }> {
//     const tokens = await this.prisma.fcmToken.findMany({
//       where: {
//         userId,
//         isActive: true,
//       },
//     });

//     if (tokens.length === 0) {
//       console.warn(`No active FCM tokens for user: ${userId}`);
//       return { success: 0, failure: 0, fcmMessageIds: [] };
//     }

//     const message = this.buildFcmMessage(notification, tokens.map(t => t.token));

//     try {
//       const response = await admin.messaging().sendEachForMulticast(message);

//       await this.handleFcmResponse(response, tokens);

//       return {
//         success: response.successCount,
//         failure: response.failureCount,
//         fcmMessageIds: response.responses
//           .filter(r => r.success)
//           .map(r => r.messageId || ''),
//       };
//     } catch (error: any) {
//       console.error('FCM send error:', error);
//       throw error;
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // SEND TO MULTIPLE USERS
//   // ══════════════════════════════════════════════════════════════

//   async sendToMultipleUsers(
//     userIds: string[],
//     notification: any,
//   ): Promise<{ totalSuccess: number; totalFailure: number }> {
//     let totalSuccess = 0;
//     let totalFailure = 0;

//     const batchSize = 500;
//     for (let i = 0; i < userIds.length; i += batchSize) {
//       const batch = userIds.slice(i, i + batchSize);
      
//       const results = await Promise.allSettled(
//         batch.map(userId => this.sendToUser(userId, notification)),
//       );

//       results.forEach(result => {
//         if (result.status === 'fulfilled') {
//           totalSuccess += result.value.success;
//           totalFailure += result.value.failure;
//         } else {
//           totalFailure++;
//         }
//       });
//     }

//     return { totalSuccess, totalFailure };
//   }

//   // ══════════════════════════════════════════════════════════════
//   // BUILD FCM MESSAGE - FIXED
//   // ══════════════════════════════════════════════════════════════

//   private buildFcmMessage(notification: any, tokens: string[]): admin.messaging.MulticastMessage {
//     const priority = this.mapPriorityToFcm(notification.priority);

//     return {
//       tokens,
//       notification: {
//         title: notification.title,
//         body: notification.body,
//         imageUrl: notification.imageUrl,
//       },
//       data: {
//         type: notification.type,
//         actionUrl: notification.actionUrl || '',
//         actionType: notification.actionType || '',
//         actionData: JSON.stringify(notification.actionData || {}),
//         notificationId: notification.notificationId || '',
//       },
//       android: {
//         priority: priority, // FIX: Now correctly typed
//         notification: {
//           channelId: this.getAndroidChannel(notification.type),
//           sound: 'default',
//           clickAction: 'FLUTTER_NOTIFICATION_CLICK',
//           priority: priority as any, // FIX: Type assertion for Android notification priority
//         },
//       },
//       apns: {
//         payload: {
//           aps: {
//             sound: 'default',
//             badge: 1,
//             category: notification.type,
//             'mutable-content': 1,
//           },
//         },
//       },
//     };
//   }

//   // FIX: Map NotificationPriority to Firebase-compatible priority
//   private mapPriorityToFcm(priority: NotificationPriority): AndroidPriority {
//     const mapping: Record<NotificationPriority, AndroidPriority> = {
//       [NotificationPriority.LOW]: 'low',
//       [NotificationPriority.NORMAL]: 'default',
//       [NotificationPriority.HIGH]: 'high',
//       [NotificationPriority.URGENT]: 'high',
//     };

//     return mapping[priority] || 'default';
//   }

//   private getAndroidChannel(type: string): string {
//     const channelMap: Record<string, string> = {
//       APP_REMINDER: 'app_reminders',
//       TASK_REMINDER: 'task_goals',
//       STREAK_REMINDER: 'task_goals',
//       MINDFUL_PAUSE: 'mindful_pauses',
//       TASK_COMPLETION: 'task_goals',
//       MILESTONE: 'achievements',
//       BREATHING_PROMPT: 'mindful_pauses',
//       WEEKLY_REPORT: 'insights',
//       SUBSCRIPTION: 'subscription',
//     };

//     return channelMap[type] || 'default';
//   }

//   // ══════════════════════════════════════════════════════════════
//   // HANDLE FCM RESPONSE
//   // ══════════════════════════════════════════════════════════════

//   private async handleFcmResponse(response: admin.messaging.BatchResponse, tokens: any[]) {
//     const invalidTokens: string[] = [];

//     response.responses.forEach((resp, idx) => {
//       if (!resp.success && resp.error) {
//         const errorCode = resp.error.code;
        
//         if (
//           errorCode === 'messaging/invalid-registration-token' ||
//           errorCode === 'messaging/registration-token-not-registered'
//         ) {
//           invalidTokens.push(tokens[idx].token);
//         }
//       }
//     });

//     if (invalidTokens.length > 0) {
//       await this.prisma.fcmToken.updateMany({
//         where: {
//           token: { in: invalidTokens },
//         },
//         data: {
//           isActive: false,
//         },
//       });

//       console.log(`Deactivated ${invalidTokens.length} invalid FCM tokens`);
//     }
//   }

//   // ══════════════════════════════════════════════════════════════
//   // TOKEN MANAGEMENT
//   // ══════════════════════════════════════════════════════════════

//   async registerToken(
//     userId: string,
//     token: string,
//     platform: string,
//     deviceInfo?: any,
//   ) {
//     const existing = await this.prisma.fcmToken.findUnique({
//       where: { token },
//     });

//     if (existing) {
//       return this.prisma.fcmToken.update({
//         where: { token },
//         data: {
//           userId,
//           platform,
//           deviceId: deviceInfo?.deviceId,
//           deviceName: deviceInfo?.deviceName,
//           appVersion: deviceInfo?.appVersion,
//           isActive: true,
//           lastUsedAt: new Date(),
//         },
//       });
//     }

//     return this.prisma.fcmToken.create({
//       data: {
//         userId,
//         token,
//         platform,
//         deviceId: deviceInfo?.deviceId,
//         deviceName: deviceInfo?.deviceName,
//         appVersion: deviceInfo?.appVersion,
//         isActive: true,
//       },
//     });
//   }

//   async removeToken(token: string) {
//     await this.prisma.fcmToken.update({
//       where: { token },
//       data: {
//         isActive: false,
//       },
//     });
//   }

//   async getUserTokens(userId: string) {
//     return this.prisma.fcmToken.findMany({
//       where: {
//         userId,
//         isActive: true,
//       },
//     });
//   }

//   async validateToken(token: string): Promise<boolean> {
//     try {
//       await admin.messaging().send(
//         {
//           token,
//           data: { validate: 'true' },
//         },
//         true,
//       );
//       return true;
//     } catch (error: any) {
//       console.error('Token validation failed:', error.code);
//       return false;
//     }
//   }
// }