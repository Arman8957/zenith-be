// src/modules/app-blocking/dto/app-permissions.dto.ts

import { IsBoolean, IsEnum, IsOptional, IsDefined, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PermissionPlatform } from '@prisma/client';

export class AppPermissionsDto {
  @ApiProperty({
    enum: PermissionPlatform,
    examples: [PermissionPlatform.ANDROID, PermissionPlatform.IOS],
    example: PermissionPlatform.ANDROID,
  })
  @IsDefined()                          
  @IsNotEmpty()                         
  @IsEnum(PermissionPlatform, {
    message: 'platform must be ANDROID or IOS',
  })
  platform!: PermissionPlatform;      

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  usageStats?: boolean;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  accessibility?: boolean;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  overlay?: boolean;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  notificationListener?: boolean;

  @ApiProperty({ required: false, description: 'All critical permissions granted' })
  @IsBoolean()
  @IsOptional()
  allGranted?: boolean;
}


export class UpdateAppPermissionsDto {
  @ApiProperty({ enum: PermissionPlatform, required: false })
  @IsEnum(PermissionPlatform)
  @IsOptional()
  platform?: PermissionPlatform;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  usageStats?: boolean;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  accessibility?: boolean;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  overlay?: boolean;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  notificationListener?: boolean;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  allGranted?: boolean;
}