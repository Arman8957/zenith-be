import { IsString, IsEnum, IsOptional, IsObject } from 'class-validator';
import { NotificationType, NotificationPriority } from '../../../common/enums/notification-type.enum';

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
  actionData?: Record<string, any>;
}
