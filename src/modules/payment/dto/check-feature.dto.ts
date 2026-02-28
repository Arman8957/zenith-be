
import { IsString, IsOptional, IsObject } from 'class-validator';

export class CheckFeatureDto {
  @IsString()
  feature!: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}