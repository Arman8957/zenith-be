import {
  IsString,
  IsOptional,
  IsInt,
  Min,
  Max,
  IsBoolean,
} from 'class-validator';

export class AddRestrictedAppDto {
  @IsString()
  packageName!: string;

  @IsString()
  appName!: string;

  @IsOptional()
  @IsString()
  iconUrl?: string;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(300)
  barrierSeconds?: number = 10;

  @IsOptional()
  @IsString()
  customMessage?: string;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean = true;
}


