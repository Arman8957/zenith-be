import { IsArray, ValidateNested, IsString, IsOptional, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

class AppItemDto {
  @IsString()
  packageName: string;

  @IsString()
  appName: string;

  @IsString()
  platform: string;   // "android", "ios", etc.
}

export class BulkAddRestrictedAppsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AppItemDto)
  apps: AppItemDto[];
}