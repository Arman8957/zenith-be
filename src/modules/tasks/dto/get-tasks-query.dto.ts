import { IsOptional, IsDateString, IsBoolean } from 'class-validator';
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