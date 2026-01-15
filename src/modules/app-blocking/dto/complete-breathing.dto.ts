import { IsString, IsInt, Min } from 'class-validator';

export class CompleteBreathingDto {
  @IsString()
  restrictedAppId: string;

  @IsInt()
  @Min(1)
  exerciseId: number;

  @IsInt()
  @Min(5)
  breathingDuration: number; // Actual duration in seconds
}