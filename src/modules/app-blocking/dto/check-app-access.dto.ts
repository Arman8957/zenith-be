import { IsOptional, IsString } from 'class-validator';

export class CheckAppAccessDto {
  @IsString()
  packageName!: string;
}