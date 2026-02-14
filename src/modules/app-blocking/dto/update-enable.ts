// src/modules/app-blocking/dto/update-app-enabled.dto.ts
import { IsBoolean, IsNotEmpty } from 'class-validator';

export class UpdateAppEnabledDto {
  @IsBoolean()
  @IsNotEmpty()
  isEnabled!: boolean;
}