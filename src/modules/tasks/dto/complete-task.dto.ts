import { IsString, IsDateString, IsOptional } from 'class-validator';

export class CompleteTaskDto {
  @IsString()
  taskId!: string;

  @IsOptional()
  @IsDateString()
  completedAt?: string; 

 
}




