import { IsString, IsInt, Min } from 'class-validator';

export class RecordAppUsageDto {
  @IsString()
  restrictedAppId: string;

  @IsInt()
  @Min(1)
  usageDuration: number; // in seconds
}