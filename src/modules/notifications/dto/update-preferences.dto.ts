import { IsBoolean, IsOptional, IsNumber, IsString, ValidateNested, IsObject } from 'class-validator';
import { Type } from 'class-transformer';

class QuietHoursDto {
  @IsBoolean()
  enabled!: boolean;

  @IsOptional()
  @IsString()
  start?: string; // "22:00" format

  @IsOptional()
  @IsString()
  end?: string; // "08:00" format
}

class CategoryPreferencesDto {
  @IsOptional()
  @IsBoolean()
  appReminders?: boolean;

  @IsOptional()
  @IsBoolean()
  taskGoals?: boolean;

  @IsOptional()
  @IsBoolean()
  streakReminders?: boolean;

  @IsOptional()
  @IsBoolean()
  mindfulPauses?: boolean;

  @IsOptional()
  @IsBoolean()
  weeklyReports?: boolean;

  @IsOptional()
  @IsBoolean()
  motivationalMessages?: boolean;
}

export class UpdatePreferencesDto {
  @IsOptional()
  @IsBoolean()
  enableNotifications?: boolean;

  @IsOptional()
  @IsBoolean()
  enablePush?: boolean;

  @IsOptional()
  @IsBoolean()
  enableInApp?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => CategoryPreferencesDto)
  categories?: CategoryPreferencesDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => QuietHoursDto)
  quietHours?: QuietHoursDto;

  @IsOptional()
  @IsNumber()
  maxDailyReminders?: number;

  @IsOptional()
  @IsNumber()
  breathingPromptInterval?: number;

  @IsOptional()
  @IsBoolean()
  soundEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  vibrationEnabled?: boolean;
}