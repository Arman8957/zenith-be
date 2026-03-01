import { IsString, IsEnum, IsOptional, IsObject } from 'class-validator';
import { NotificationType, NotificationPriority } from '@prisma/client'; 

export class SendNotificationDto {
  @IsEnum(NotificationType)
  type!: NotificationType;

  @IsString()
  title!: string;

  @IsString()
  body!: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority;

  @IsOptional()
  @IsString()
  actionUrl?: string;

  @IsOptional()
  @IsString()
  actionType?: string;

  @IsOptional()
  @IsObject()
  actionData?: any;
}