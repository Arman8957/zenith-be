import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationService } from './notification.service';

import { FcmService } from './fcm.service';

import { PrismaService } from '../../prisma/prisma.service';
import { NotificationSchedulerService } from './scheduler.service';
import { NotificationController } from './notification.controller';

@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [NotificationController],
  providers: [
    NotificationService,
    FcmService,
    NotificationSchedulerService,
    PrismaService,
  ],
  exports: [NotificationService, FcmService],
})
export class NotificationModule {}