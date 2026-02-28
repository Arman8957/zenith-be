import { IsString, IsEnum, IsOptional } from 'class-validator';

export enum CancellationReason {
  TOO_EXPENSIVE = 'TOO_EXPENSIVE',
  NOT_USING_ENOUGH = 'NOT_USING_ENOUGH',
  FOUND_ALTERNATIVE = 'FOUND_ALTERNATIVE',
  TECHNICAL_ISSUES = 'TECHNICAL_ISSUES',
  OTHER = 'OTHER',
}

export class CancelSubscriptionDto {
  @IsEnum(CancellationReason)
  reason!: CancellationReason;

  @IsOptional()
  @IsString()
  feedback?: string;
}
