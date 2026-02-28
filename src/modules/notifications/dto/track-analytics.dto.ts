import { IsString, IsEnum, IsDateString, IsOptional, IsObject } from 'class-validator';

export enum NotificationEvent {
  DELIVERED = 'DELIVERED',
  OPENED = 'OPENED',
  DISMISSED = 'DISMISSED',
  ACTION_TAKEN = 'ACTION_TAKEN',
}

export class TrackAnalyticsDto {
  @IsString()
  notificationId!: string;

  @IsEnum(NotificationEvent)
  event!: NotificationEvent;

  @IsDateString()
  timestamp!: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}