import { IsString, IsOptional } from 'class-validator';

export class LogoutDto {
  @IsString()
  @IsOptional()  // Makes it optional so logout can work even if not sent (if you later switch to payload-based)
  sessionId?: string;
}