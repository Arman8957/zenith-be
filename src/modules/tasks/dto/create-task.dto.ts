import { IsString, IsOptional, IsEnum, IsArray, IsInt, Min } from 'class-validator';
import { TaskFrequency } from '@prisma/client';

export class CreateTaskDto {
  @IsString()
  taskName: string;

  @IsOptional()
  @IsString()
  scheduledTime?: string; // Format: "HH:mm"

  @IsOptional()
  @IsEnum(TaskFrequency)
  frequency?: TaskFrequency = TaskFrequency.DAILY;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  customDays?: number[]; // 0-6 for Sunday-Saturday

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  priority?: number = 0;
}