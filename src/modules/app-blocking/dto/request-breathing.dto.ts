import { IsString, IsOptional, IsInt } from 'class-validator';

export class RequestBreathingDto {
  @IsString()
  restrictedAppId: string;

  @IsOptional()
  @IsInt()
  exerciseId?: number;
}