import { IsOptional, IsDateString, IsBoolean, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export class GetTasksQueryDto {
  @IsOptional()
  @IsDateString()
  date?: string; // ISO format, defaults to today

  @IsOptional()
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  includeCompleted?: boolean = true;
}

export class GetTaskDto {
  @IsOptional()
  @IsString()
  taskId?: string;
}
