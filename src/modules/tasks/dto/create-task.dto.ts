import { IsString, IsOptional, IsEnum, IsArray, IsInt, Min, MaxLength, Max, IsBoolean } from 'class-validator';
import { TaskFrequency } from '@prisma/client';

export class CreateTaskDto {
  @IsString()
  taskName!: string;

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

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  isCompleted?: boolean;


}



export class UpdateTaskDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  taskName?: string;

  @IsOptional()
  @IsString()
  scheduledTime?: string; 

  @IsOptional()
  @IsEnum(TaskFrequency)
  frequency?: TaskFrequency;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  customDays?: number[]; 

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10)
  priority?: number; 

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}