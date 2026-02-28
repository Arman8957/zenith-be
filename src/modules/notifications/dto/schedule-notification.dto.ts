import { IsString, IsEnum, IsBoolean, IsArray, IsOptional, IsInt } from 'class-validator';
import { NotificationType } from '@prisma/client';

export class ScheduleNotificationDto {
  @IsString()
  templateKey!: string;

  @IsEnum(NotificationType)
  type!: NotificationType;

  @IsBoolean()
  isRecurring!: boolean;

  @IsOptional()
  @IsString()
  frequency?: string;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  daysOfWeek?: number[];

  @IsString()
  timeOfDay!: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsString()
  customTitle?: string;

  @IsOptional()
  @IsString()
  customBody?: string;
}