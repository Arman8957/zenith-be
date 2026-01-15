// src/modules/tasks/tasks.controller.ts
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';

import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { CompleteTaskDto } from './dto/complete-task.dto';
import { GetTasksQueryDto } from './dto/get-tasks-query.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';

@Controller('tasks')
@UseGuards(JwtAuthGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

 
  @Post()
  async createTask(@Request() req, @Body() createTaskDto: CreateTaskDto) {
    return this.tasksService.createTask(req.user.id, createTaskDto);
  }

 
  @Get()
  async getTasks(@Request() req, @Query() query: GetTasksQueryDto) {
    return this.tasksService.getTasks(
      req.user.id,
      query.date,
      query.includeCompleted,
    );
  }


  @Get('status')
  async getTaskStatus(@Request() req) {
    return this.tasksService.getTaskCompletionStatus(req.user.id);
  }

  @Post('complete')
  async completeTask(@Request() req, @Body() completeTaskDto: CompleteTaskDto) {
    return this.tasksService.completeTask(req.user.id, completeTaskDto);
  }

  @Post(':id/uncomplete')
  async uncompleteTask(@Request() req, @Param('id') taskId: string) {
    return this.tasksService.uncompleteTask(req.user.id, taskId);
  }

  @Put(':id')
  async updateTask(
    @Request() req,
    @Param('id') taskId: string,
    @Body() updateTaskDto: UpdateTaskDto,
  ) {
    return this.tasksService.updateTask(req.user.id, taskId, updateTaskDto);
  }


  @Delete(':id')
  async deleteTask(@Request() req, @Param('id') taskId: string) {
    return this.tasksService.deleteTask(req.user.id, taskId);
  }
}