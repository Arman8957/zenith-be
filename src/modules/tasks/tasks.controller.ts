// src/modules/tasks/tasks.controller.ts
import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Patch,
  HttpCode,
  HttpStatus,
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

  // ==================== CREATE ====================
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createTask(@Request() req, @Body() createTaskDto: CreateTaskDto) {
    return this.tasksService.createTask(req.user.id, createTaskDto);
  }

  // ==================== READ (GET) ====================

  // IMPORTANT: Specific routes MUST come BEFORE dynamic routes (:id)
  // Otherwise :id will catch these routes

  @Get('status')
  @HttpCode(HttpStatus.OK)
  async getTaskStatus(@Request() req) {
    return this.tasksService.getTaskCompletionStatus(req.user.id);
  }

  @Get('range')
  @HttpCode(HttpStatus.OK)
  async getTasksByDateRange(
    @Request() req,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    if (!startDate || !endDate) {
      return {
        error: 'Both startDate and endDate are required',
        statusCode: HttpStatus.BAD_REQUEST,
      };
    }
    return this.tasksService.getTasksByDateRange(
      req.user.id,
      startDate,
      endDate,
    );
  }

  @Get('history')
  @HttpCode(HttpStatus.OK)
  async getTaskHistory(@Request() req, @Query('limit') limit?: string) {
    const limitNumber = limit
      ? Math.min(Math.max(parseInt(limit, 10), 1), 365)
      : 30;
    return this.tasksService.getTaskHistory(req.user.id, limitNumber);
  }

  // Get all tasks (with optional filters)
  @Get()
  @HttpCode(HttpStatus.OK)
  async getTasks(@Request() req, @Query() query: GetTasksQueryDto) {
    return this.tasksService.getTasks(
      req.user.id,
      query.date,
      query.includeCompleted,
    );
  }

  // Get single task - MUST be after all specific GET routes
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getTask(@Request() req, @Param('id') taskId: string) {
    return this.tasksService.getTask(req.user.id, taskId);
  }

  // ==================== UPDATE ====================

  @Post('complete')
  @HttpCode(HttpStatus.OK)
  async completeTask(@Request() req, @Body() completeTaskDto: CompleteTaskDto) {
    return this.tasksService.completeTask(req.user.id, completeTaskDto);
  }

  @Post(':id/uncomplete')
  @HttpCode(HttpStatus.OK)
  async uncompleteTask(@Request() req, @Param('id') taskId: string) {
    return this.tasksService.uncompleteTask(req.user.id, taskId);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async updateTask(
    @Request() req,
    @Param('id') taskId: string,
    @Body() updateTaskDto: UpdateTaskDto,
  ) {
    return this.tasksService.updateTask(req.user.id, taskId, updateTaskDto);
  }

  // ==================== DELETE ====================

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deleteTask(@Request() req, @Param('id') taskId: string) {
    return this.tasksService.deleteTask(req.user.id, taskId);
  }
}
