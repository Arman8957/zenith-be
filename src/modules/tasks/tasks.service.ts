// src/modules/tasks/tasks.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { CompleteTaskDto } from './dto/complete-task.dto';

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  // async createTask(userId: string, createTaskDto: CreateTaskDto) {
  //   const { taskName, scheduledTime, frequency, customDays, notes, priority } = createTaskDto;

  //   // Get today's date at midnight for consistency
  //   const today = new Date();
  //   today.setHours(0, 0, 0, 0);

  //   // Check if task with same name already exists for today
  //   const existingTask = await this.prisma.userTask.findUnique({
  //     where: {
  //       userId_taskName_date: {
  //         userId,
  //         taskName,
  //         date: today,
  //       },
  //     },
  //   });

  //   if (existingTask) {
  //     throw new BadRequestException('Task with this name already exists for today');
  //   }

  //   // Create the task
  //   const task = await this.prisma.userTask.create({
  //     data: {
  //       userId,
  //       taskName,
  //       scheduledTime,
  //       frequency: frequency || 'DAILY',
  //       customDays: customDays || [],
  //       notes,
  //       priority: priority || 0,
  //       date: today,
  //     },
  //   });

  //   // Update daily stats
  //   await this.updateDailyStats(userId, today);

  //   return task;
  // }

  async createTask(userId: string, createTaskDto: CreateTaskDto) {
  const { taskName, scheduledTime, frequency, customDays, notes, priority, isEnabled } = createTaskDto;
  
  // FIXED: Use UTC date consistently
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  console.log('Creating task with date:', today.toISOString()); // Debug log

  // Check if task with same name already exists for today
  const existingTask = await this.prisma.userTask.findUnique({
    where: {
      userId_taskName_date: {
        userId,
        taskName,
        date: today,
      },
    },
  });

  if (existingTask) {
    throw new BadRequestException('Task with this name already exists for today');
  }

  // Create the task
  const task = await this.prisma.userTask.create({
    data: {
      userId,
      taskName,
      scheduledTime,
      frequency: frequency || 'DAILY',
      customDays: customDays || [],
      notes,
      priority: priority || 0,
      date: today,
      isEnabled: isEnabled ?? true,
    },
  });

  console.log('Task created:', task); // Debug log

  // Update daily stats
  await this.updateDailyStats(userId, today);

  return task;
}


  async getTasks(userId: string, date?: string, includeCompleted: boolean = true, onlyEnabled: boolean = true,) {
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);

    const where: any = {
      userId,
      date: targetDate,
    };

    if (!includeCompleted) {
      where.isCompleted = false;
    }
    
    if(onlyEnabled) {
      where.isEnabled = true;
    }

    const tasks = await this.prisma.userTask.findMany({
      where,
      orderBy: [
        { isCompleted: 'asc' },
        { priority: 'desc' },
        { scheduledTime: 'asc' },
      ],
    });

    // Get completion stats
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.isCompleted).length;
    const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return {
      tasks,
      stats: {
        total: totalTasks,
        completed: completedTasks,
        pending: totalTasks - completedTasks,
        completionPercentage,
        
        canUnlockApps: completedTasks >= 5,
      },
    };
  }


  async completeTask(userId: string, completeTaskDto: CompleteTaskDto) {
    const { taskId, completedAt } = completeTaskDto;

    // Find the task
    const task = await this.prisma.userTask.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (task.userId !== userId) {
      throw new BadRequestException('You do not have permission to complete this task');
    }

    if (task.isCompleted) {
      throw new BadRequestException('Task is already completed');
    }

    if(!task.isEnabled) {
      throw new BadRequestException('This task is currently disabled');

    }

    // Mark task as completed
    const updatedTask = await this.prisma.userTask.update({
      where: { id: taskId },
      data: {
        isCompleted: true,
        completedAt: completedAt ? new Date(completedAt) : new Date(),
      },
    });

    // Update daily stats
    const taskDate = new Date(task.date);
    taskDate.setHours(0, 0, 0, 0);
    await this.updateDailyStats(userId, taskDate);

    // Update user's streak and focus score
    await this.updateUserStats(userId);

    // Check if minimum tasks are completed
    const todaysTasks = await this.getTasks(userId);

    return {
      task: updatedTask,
      canUnlockApps: todaysTasks.stats.completed >= 5,
      completedCount: todaysTasks.stats.completed,
      totalCount: todaysTasks.stats.total,
    };
  }

 
  async uncompleteTask(userId: string, taskId: string) {
    const task = await this.prisma.userTask.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    if (task.userId !== userId) {
      throw new BadRequestException('You do not have permission to modify this task');
    }

    const updatedTask = await this.prisma.userTask.update({
      where: { id: taskId },
      data: {
        isCompleted: false,
        isEnabled: true,
        completedAt: null,
      },
    });

    // Update daily stats
    const taskDate = new Date(task.date);
    taskDate.setHours(0, 0, 0, 0);
    await this.updateDailyStats(userId, taskDate);

    return updatedTask;
  }

  // async updateTask(userId: string, taskId: string, updateTaskDto: UpdateTaskDto) {
  //   const task = await this.prisma.userTask.findUnique({
  //     where: { id: taskId },
  //   });

  //   if (!task) {
  //     throw new NotFoundException('Task not found');
  //   }

  //   if (task.userId !== userId) {
  //     throw new BadRequestException('You do not have permission to update this task');
  //   }

  //   return this.prisma.userTask.update({
  //     where: { id: taskId },
  //     data: updateTaskDto,
  //   });
  // }

 
  async deleteTask(userId: string, taskId: string) {
    const task = await this.prisma.userTask.findUnique({
      where: { id: taskId },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }
    console.log('Found task:', task);

    if (task.userId !== userId) {
      throw new BadRequestException('You do not have permission to delete this task');
    }

    await this.prisma.userTask.delete({
      where: { id: taskId },
    });

    // Update daily stats
    const taskDate = new Date(task.date);
    taskDate.setHours(0, 0, 0, 0);
    await this.updateDailyStats(userId, taskDate);

    return { message: 'Task deleted successfully' };
  }


  async getTaskCompletionStatus(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tasks = await this.prisma.userTask.findMany({
      where: {
        userId,
        date: today,
      },
    });

    const completedCount = tasks.filter(t => t.isCompleted).length;
    const totalCount = tasks.length;
    const canUnlockApps = completedCount >= 5;

    return {
      completed: completedCount,
      total: totalCount,
      required: 5,
      canUnlockApps,
      remainingTasks: Math.max(0, 5 - completedCount),
    };
  }

 
  private async updateDailyStats(userId: string, date: Date) {
    const tasks = await this.prisma.userTask.findMany({
      where: {
        userId,
        date,
      },
    });

    const completedCount = tasks.filter(t => t.isCompleted).length;

    await this.prisma.dailyStats.upsert({
      where: {
        userId_date: {
          userId,
          date,
        },
      },
      create: {
        userId,
        date,
        tasksCompleted: completedCount,
        tasksTotal: tasks.length,
      },
      update: {
        tasksCompleted: completedCount,
        tasksTotal: tasks.length,
        updatedAt: new Date(),
      },
    });
  }


  private async updateUserStats(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Get today's completion status
    const todayStats = await this.prisma.dailyStats.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    });

    if (!todayStats || todayStats.tasksCompleted < 5) {
      return; // Don't update streak if minimum not met
    }

    // Get yesterday's stats
    const yesterdayStats = await this.prisma.dailyStats.findUnique({
      where: {
        userId_date: {
          userId,
          date: yesterday,
        },
      },
    });

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) return;

    let newStreak = 1;

    // Check if yesterday was also completed
    if (yesterdayStats && yesterdayStats.tasksCompleted >= 5) {
      newStreak = user.streakDays + 1;
    }

    // Update user
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        streakDays: newStreak,
        focusScore: user.focusScore + 10, 
        lastActiveDate: new Date(),
      },
    });
  }


  // Add this method to get a single task
async getTask(userId: string, taskId: string) {
  const task = await this.prisma.userTask.findUnique({
    where: { id: taskId },
  });

  if (!task) {
    throw new NotFoundException('Task not found');
  }

  if (task.userId !== userId) {
    throw new BadRequestException('You do not have permission to view this task');
  }

  return task;
}

// Update the existing updateTask method to be more comprehensive
async updateTask(userId: string, taskId: string, updateTaskDto: UpdateTaskDto) {
  const task = await this.prisma.userTask.findUnique({
    where: { id: taskId },
  });

  if (!task) {
    throw new NotFoundException('Task not found');
  }

  if (task.userId !== userId) {
    throw new BadRequestException('You do not have permission to update this task');
  }

  // If taskName is being changed, check if it conflicts with existing tasks
  if (updateTaskDto.taskName && updateTaskDto.taskName !== task.taskName) {
    const taskDate = new Date(task.date);
    taskDate.setHours(0, 0, 0, 0);

    const existingTask = await this.prisma.userTask.findUnique({
      where: {
        userId_taskName_date: {
          userId,
          taskName: updateTaskDto.taskName,
          date: taskDate,
        },
      },
    });

    if (existingTask && existingTask.id !== taskId) {
      throw new BadRequestException('A task with this name already exists for this date');
    }
  }

  // Update the task
  const updatedTask = await this.prisma.userTask.update({
    where: { id: taskId },
    data: {
      ...(updateTaskDto.taskName !== undefined && { taskName: updateTaskDto.taskName }),
      ...(updateTaskDto.scheduledTime !== undefined && { scheduledTime: updateTaskDto.scheduledTime }),
      ...(updateTaskDto.frequency !== undefined && { frequency: updateTaskDto.frequency }),
      ...(updateTaskDto.customDays !== undefined && { customDays: updateTaskDto.customDays }),
      ...(updateTaskDto.notes !== undefined && { notes: updateTaskDto.notes }),
      ...(updateTaskDto.priority !== undefined && { priority: updateTaskDto.priority }),
      ...(updateTaskDto.isEnabled !== undefined && { isEnabled: updateTaskDto.isEnabled}),
      ...(updateTaskDto.isCompleted !== undefined && {isCompleted: updateTaskDto.isCompleted})
    },
  });

  return updatedTask;
}

// Add method to get tasks by date range
async getTasksByDateRange(userId: string, startDate: string, endDate: string) {
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);

  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);

  const tasks = await this.prisma.userTask.findMany({
    where: {
      userId,
      date: {
        gte: start,
        lte: end,
      },
    },
    orderBy: [
      { date: 'desc' },
      { isCompleted: 'asc' },
      { priority: 'desc' },
      { scheduledTime: 'asc' },
    ],
  });

  // Group tasks by date
  const tasksByDate = tasks.reduce((acc, task) => {
    const dateKey = task.date.toISOString().split('T')[0];
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(task);
    return acc;
  }, {} as Record<string, typeof tasks>);

  return {
    tasks: tasksByDate,
    totalTasks: tasks.length,
    completedTasks: tasks.filter(t => t.isCompleted).length,
  };
}

// Add method to get task history/analytics
async getTaskHistory(userId: string, limit: number = 30) {
  const endDate = new Date();
  endDate.setHours(23, 59, 59, 999);

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - limit);
  startDate.setHours(0, 0, 0, 0);

  const dailyStats = await this.prisma.dailyStats.findMany({
    where: {
      userId,
      date: {
        gte: startDate,
        lte: endDate,
      },
    },
    orderBy: {
      date: 'desc',
    },
  });

  const totalCompleted = dailyStats.reduce((sum, stat) => sum + stat.tasksCompleted, 0);
  const totalTasks = dailyStats.reduce((sum, stat) => sum + stat.tasksTotal, 0);
  const averageCompletion = dailyStats.length > 0 
    ? Math.round((totalCompleted / totalTasks) * 100) 
    : 0;

  return {
    history: dailyStats,
    summary: {
      totalCompleted,
      totalTasks,
      averageCompletionRate: averageCompletion,
      daysTracked: dailyStats.length,
    },
  };
}

}