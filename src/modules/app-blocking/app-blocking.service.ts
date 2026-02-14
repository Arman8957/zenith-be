// src/modules/app-blocking/app-blocking.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AddRestrictedAppDto } from './dto/add-restricted-app.dto';
import { UpdateRestrictedAppDto } from './dto/update-restricted-app.dto';
import { CompleteBreathingDto } from './dto/complete-breathing.dto';
import { RecordAppUsageDto } from './dto/record-app-usage.dto';
import { BulkAddRestrictedAppsDto } from './dto/bulk-add-restricted-apps.dto';
import {
  AppPermissionsDto,
  UpdateAppPermissionsDto,
} from './dto/app-permissions.dto';
import { PermissionPlatform } from '@prisma/client';

@Injectable()
export class AppBlockingService {
  private readonly DEFAULT_UNLOCK_DURATION = 30 * 60 * 1000; // 30 minutes
  private readonly PERMISSIONS_MODEL_NAME = 'AppPermission';

  constructor(private prisma: PrismaService) {}

  async addRestrictedApp(
    userId: string,
    addRestrictedAppDto: AddRestrictedAppDto,
  ) {
    const {
      packageName,
      appName,
      iconUrl,
      barrierSeconds,
      customMessage,
      isEnabled,
    } = addRestrictedAppDto;

    // Check if app already exists
    const existingApp = await this.prisma.restrictedApp.findUnique({
      where: {
        userId_packageName: {
          userId,
          packageName,
        },
      },
    });

    if (existingApp) {
      throw new BadRequestException(
        'This app is already in your restricted list',
      );
    }

    return this.prisma.restrictedApp.create({
      data: {
        userId,
        packageName,
        appName,
        iconUrl,
        barrierSeconds: barrierSeconds || 10,
        customMessage,
        isEnabled: isEnabled !== undefined ? isEnabled : true,
      },
    });
  }

  async getRestrictedApps(userId: string, includeDisabled: boolean = false) {
    const where: any = { userId };

    if (!includeDisabled) {
      where.isEnabled = true;
    }

    const apps = await this.prisma.restrictedApp.findMany({
      where,
      orderBy: [{ isEnabled: 'desc' }, { appName: 'asc' }],
    });

    return {
      apps,
      total: apps.length,
      enabled: apps.filter((a) => a.isEnabled).length,
    };
  }

  async updateRestrictedApp(
    userId: string,
    restrictedAppId: string,
    updateRestrictedAppDto: UpdateRestrictedAppDto,
  ) {
    const app = await this.prisma.restrictedApp.findUnique({
      where: { id: restrictedAppId },
    });

    if (!app) {
      throw new NotFoundException('Restricted app not found');
    }

    if (app.userId !== userId) {
      throw new BadRequestException(
        'You do not have permission to update this app',
      );
    }

    return this.prisma.restrictedApp.update({
      where: { id: restrictedAppId },
      data: updateRestrictedAppDto,
    });
  }

  async deleteRestrictedApp(userId: string, restrictedAppId: string) {
    const app = await this.prisma.restrictedApp.findUnique({
      where: { id: restrictedAppId },
    });

    if (!app) {
      throw new NotFoundException('Restricted app not found');
    }

    if (app.userId !== userId) {
      throw new BadRequestException(
        'You do not have permission to delete this app',
      );
    }

    await this.prisma.restrictedApp.delete({
      where: { id: restrictedAppId },
    });

    return { message: 'Restricted app removed successfully' };
  }

  async checkAppAccess(userId: string, packageName: string) {
    // Step 1: Check if minimum tasks are completed
    const taskStatus = await this.getTaskCompletionStatus(userId);

    if (!taskStatus.canUnlockApps) {
      return {
        canAccess: false,
        reason: 'TASKS_NOT_COMPLETED',
        message: `Complete ${taskStatus.remainingTasks} more task(s) to unlock apps`,
        tasksRequired: taskStatus.required,
        tasksCompleted: taskStatus.completed,
        tasksRemaining: taskStatus.remainingTasks,
      };
    }

    // Step 2: Check if app is in restricted list
    const restrictedApp = await this.prisma.restrictedApp.findUnique({
      where: {
        userId_packageName: {
          userId,
          packageName,
        },
      },
    });

    if (!restrictedApp || !restrictedApp.isEnabled) {
      return {
        canAccess: true,
        reason: 'NOT_RESTRICTED',
        message: 'App is not restricted',
      };
    }

    // Step 3: Check if there's an active unlock session
    const activeSession = await this.prisma.appUnlockSession.findFirst({
      where: {
        userId,
        restrictedAppId: restrictedApp.id,
        isActive: true,
        expiresAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        expiresAt: 'desc',
      },
    });

    if (activeSession) {
      const remainingTime = Math.floor(
        (activeSession.expiresAt.getTime() - Date.now()) / 1000,
      );

      return {
        canAccess: true,
        reason: 'ACTIVE_SESSION',
        message: 'App is unlocked',
        sessionId: activeSession.id,
        expiresAt: activeSession.expiresAt,
        remainingSeconds: remainingTime,
      };
    }

    // Step 4: Breathing exercise required
    return {
      canAccess: false,
      reason: 'BREATHING_REQUIRED',
      message: 'Complete breathing exercise to unlock',
      restrictedApp: {
        id: restrictedApp.id,
        appName: restrictedApp.appName,
        barrierSeconds: restrictedApp.barrierSeconds,
        customMessage: restrictedApp.customMessage,
      },
    };
  }

  async getBreathingExercises(userId: string, restrictedAppId?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { isPremium: true },
    });

    const where: any = { isActive: true };

    // Non-premium users can only see free exercises
    if (!user?.isPremium) {
      where.isPremium = false;
    }

    const exercises = await this.prisma.breathingExercise.findMany({
      where,
      orderBy: [{ difficulty: 'asc' }, { duration: 'asc' }],
    });

    // Handle restrictedApp separately to avoid type issues
    if (restrictedAppId) {
      const restrictedApp = await this.prisma.restrictedApp.findUnique({
        where: { id: restrictedAppId },
        select: {
          id: true,
          appName: true,
          barrierSeconds: true,
          customMessage: true,
        },
      });

      return {
        exercises,
        restrictedApp,
      };
    }

    return {
      exercises,
      restrictedApp: null,
    };
  }

  async completeBreathing(
    userId: string,
    completeBreathingDto: CompleteBreathingDto,
  ) {
    const { restrictedAppId, exerciseId, breathingDuration } =
      completeBreathingDto;

    // Verify restricted app exists and belongs to user
    const restrictedApp = await this.prisma.restrictedApp.findUnique({
      where: { id: restrictedAppId },
    });

    if (!restrictedApp) {
      throw new NotFoundException('Restricted app not found');
    }

    if (restrictedApp.userId !== userId) {
      throw new BadRequestException('Invalid restricted app');
    }

    // Verify breathing exercise exists
    const exercise = await this.prisma.breathingExercise.findUnique({
      where: { id: exerciseId },
    });

    if (!exercise) {
      throw new NotFoundException('Breathing exercise not found');
    }

    // Check if user has access to premium exercises
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { isPremium: true },
    });

    if (exercise.isPremium && !user?.isPremium) {
      throw new ForbiddenException(
        'This exercise requires premium subscription',
      );
    }

    // Validate breathing duration (should be close to expected duration)
    const expectedDuration =
      exercise.duration ||
      exercise.cycles *
        (exercise.inhale +
          exercise.hold +
          exercise.exhale +
          exercise.holdAfterExhale);

    if (breathingDuration < expectedDuration * 0.8) {
      throw new BadRequestException('Breathing exercise completed too quickly');
    }

    // Create unlock session
    const expiresAt = new Date(Date.now() + this.DEFAULT_UNLOCK_DURATION);

    const session = await this.prisma.appUnlockSession.create({
      data: {
        userId,
        restrictedAppId,
        exerciseId,
        exerciseName: exercise.name,
        breathingDuration,
        expiresAt,
      },
    });

    // Update daily stats
    await this.updateDailyStatsForBreathing(userId, breathingDuration);

    // Update user focus score
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        focusScore: {
          increment: 5,
        },
      },
    });

    const remainingTime = Math.floor((expiresAt.getTime() - Date.now()) / 1000);

    return {
      success: true,
      message: 'App unlocked successfully',
      session: {
        id: session.id,
        expiresAt: session.expiresAt,
        remainingSeconds: remainingTime,
      },
      app: {
        name: restrictedApp.appName,
        packageName: restrictedApp.packageName,
      },
    };
  }

  /**
   * Record app usage time
   */
  async recordAppUsage(userId: string, recordAppUsageDto: RecordAppUsageDto) {
    const { restrictedAppId, usageDuration } = recordAppUsageDto;

    const restrictedApp = await this.prisma.restrictedApp.findUnique({
      where: { id: restrictedAppId },
    });

    if (!restrictedApp) {
      throw new NotFoundException('Restricted app not found');
    }

    if (restrictedApp.userId !== userId) {
      throw new BadRequestException('Invalid restricted app');
    }

    // Update restricted app stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if we need to reset daily stats
    const lastReset = new Date(restrictedApp.lastResetDate);
    lastReset.setHours(0, 0, 0, 0);

    let updateData: any = {
      totalUsageSec: {
        increment: usageDuration,
      },
    };

    if (lastReset < today) {
      // Reset daily stats
      updateData = {
        ...updateData,
        todayUsageSec: usageDuration,
        todayBlocks: 0,
        lastResetDate: today,
      };
    } else {
      // Increment daily stats
      updateData.todayUsageSec = {
        increment: usageDuration,
      };
    }

    await this.prisma.restrictedApp.update({
      where: { id: restrictedAppId },
      data: updateData,
    });

    // Update active session
    const activeSession = await this.prisma.appUnlockSession.findFirst({
      where: {
        userId,
        restrictedAppId,
        isActive: true,
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (activeSession) {
      await this.prisma.appUnlockSession.update({
        where: { id: activeSession.id },
        data: {
          usageDuration: {
            increment: usageDuration,
          },
        },
      });
    }

    return {
      success: true,
      todayUsage: restrictedApp.todayUsageSec + usageDuration,
      totalUsage: restrictedApp.totalUsageSec + usageDuration,
    };
  }

  async getAppStatistics(userId: string, restrictedAppId?: string) {
    const where: any = { userId };

    if (restrictedAppId) {
      where.id = restrictedAppId;
    }

    const apps = await this.prisma.restrictedApp.findMany({
      where,
      select: {
        id: true,
        appName: true,
        packageName: true,
        todayUsageSec: true,
        todayBlocks: true,
        totalUsageSec: true,
        totalBlocks: true,
        lastResetDate: true,
      },
    });

    // Get breathing stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dailyStats = await this.prisma.dailyStats.findUnique({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
    });

    return {
      apps: apps.map((app) => ({
        ...app,
        todayUsageMinutes: Math.floor(app.todayUsageSec / 60),
        totalUsageMinutes: Math.floor(app.totalUsageSec / 60),
      })),
      dailyStats: {
        breathingExercises: dailyStats?.breathingExercises || 0,
        totalBreathingTime: dailyStats?.totalBreathingTime || 0,
        totalFocusTime: dailyStats?.totalFocusTime || 0,
      },
    };
  }

  /**
   * Helper: Get task completion status
   */
  private async getTaskCompletionStatus(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const tasks = await this.prisma.userTask.findMany({
      where: {
        userId,
        date: today,
      },
    });

    const completedCount = tasks.filter((t) => t.isCompleted).length;
    const canUnlockApps = completedCount >= 5;

    return {
      completed: completedCount,
      total: tasks.length,
      required: 5,
      canUnlockApps,
      remainingTasks: Math.max(0, 5 - completedCount),
    };
  }

  private async updateDailyStatsForBreathing(
    userId: string,
    breathingDuration: number,
  ) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await this.prisma.dailyStats.upsert({
      where: {
        userId_date: {
          userId,
          date: today,
        },
      },
      create: {
        userId,
        date: today,
        breathingExercises: 1,
        totalBreathingTime: breathingDuration,
      },
      update: {
        breathingExercises: {
          increment: 1,
        },
        totalBreathingTime: {
          increment: breathingDuration,
        },
        updatedAt: new Date(),
      },
    });
  }

  /**
   * Cleanup expired sessions (can be called via cron job)
   */
  async cleanupExpiredSessions() {
    const result = await this.prisma.appUnlockSession.updateMany({
      where: {
        isActive: true,
        expiresAt: {
          lt: new Date(),
        },
      },
      data: {
        isActive: false,
      },
    });

    return {
      deactivated: result.count,
    };
  }


  async bulkAddRestrictedApps(userId: string, dto: BulkAddRestrictedAppsDto) {
    const { apps } = dto;

    if (apps.length === 0) {
      throw new BadRequestException('No apps provided');
    }

    // Get existing packageNames for this user (to skip duplicates)
    const existing = await this.prisma.restrictedApp.findMany({
      where: { userId },
      select: { packageName: true },
    });
    const existingPackages = new Set(existing.map((e) => e.packageName));

    // Prepare records — skip already existing ones
    const toCreate = apps
      .filter((app) => !existingPackages.has(app.packageName))
      .map((app) => ({
        userId,
        packageName: app.packageName,
        appName: app.appName,
        // platform: app.platform,           // ← add column to schema if you want to store it
        iconUrl: null, // can be added later / from client
        barrierSeconds: 10, // default
        customMessage: null,
        isEnabled: true,
      }));

    if (toCreate.length === 0) {
      return {
        added: 0,
        skipped: apps.length,
        message: 'All provided apps were already in the list',
      };
    }

    // Bulk create
    await this.prisma.restrictedApp.createMany({
      data: toCreate,
      skipDuplicates: true, // extra safety (unique constraint must exist)
    });

    return {
      added: toCreate.length,
      skipped: apps.length - toCreate.length,
      message: `Successfully added ${toCreate.length} new app(s)`,
    };
  }

  async toggleAppEnabled(
  userId: string,
  restrictedAppId: string,
  isEnabled: boolean,
) {
  const app = await this.prisma.restrictedApp.findUnique({
    where: { id: restrictedAppId },
  });

  if (!app) {
    throw new NotFoundException(`Restricted app with ID "${restrictedAppId}" not found`);
  }

  if (app.userId !== userId) {
    throw new ForbiddenException('You do not have permission to update this app');
  }

  // Optional: If disabling the app, you might want to expire any active sessions
  if (!isEnabled) {
    await this.prisma.appUnlockSession.updateMany({
      where: {
        restrictedAppId,
        isActive: true,
      },
      data: {
        isActive: false,
      },
    });
  }

  const updatedApp = await this.prisma.restrictedApp.update({
    where: { id: restrictedAppId },
    data: { isEnabled },
  });

  return {
    message: `App ${isEnabled ? 'enabled' : 'disabled'} successfully`,
    app: {
      id: updatedApp.id,
      appName: updatedApp.appName,
      packageName: updatedApp.packageName,
      isEnabled: updatedApp.isEnabled,
    },
  };
}


  //================================app blocking

  async getBlockedAppsSimple(
    userId: string,
    page: number = 1,
    limit: number = 20,
  ) {
    const skip = (page - 1) * limit;
    const take = limit;

    // Count total for pagination metadata
    const total = await this.prisma.restrictedApp.count({
      where: {
        userId,
        isEnabled: true,
      },
    });

    const apps = await this.prisma.restrictedApp.findMany({
      where: {
        userId,
        isEnabled: true,
      },
      select: {
        id: true, // useful for frontend (update/delete)
        packageName: true,
        appName: true,
        // platform: true,      // if you added the field
        iconUrl: true,
        barrierSeconds: true,
        isEnabled: true,
        createdAt: true,
      },
      orderBy: [{ appName: 'asc' }],
      skip,
      take,
    });

    const totalPages = Math.ceil(total / limit);

    return {
      apps,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  async upsertAppPermissions(userId: string, dto: AppPermissionsDto) {
    const {
      platform,
      usageStats = false,
      accessibility = false,
      overlay = false,
      notificationListener = false,
      allGranted = false,
    } = dto;

    // Business rule – compute allGranted if possible
    const computedAllGranted =
      platform === PermissionPlatform.ANDROID
        ? usageStats && accessibility && overlay
        : allGranted;

    return this.prisma.appPermission.upsert({
      where: {
        userId_platform: { userId, platform },
      },
      create: {
        userId,
        platform,
        usageStats,
        accessibility,
        overlay,
        notificationListener,
        allGranted: computedAllGranted,
        lastUpdatedAt: new Date(),
      },
      update: {
        usageStats,
        accessibility,
        overlay,
        notificationListener,
        allGranted: computedAllGranted,
        lastUpdatedAt: new Date(),
      },
    });
  }

  async getLatestAppPermissions(userId: string) {
    const records = await this.prisma.appPermission.findMany({
      where: { userId },
      orderBy: { lastUpdatedAt: 'desc' },
    });

    if (records.length === 0) {
      return {
        status: 'not_set',
        permissions: {},
        lastUpdatedAt: null,
      };
    }

    // Return latest per platform (most clients care about latest record per platform)
    const latestByPlatform = records.reduce(
      (acc, curr) => {
        if (
          !acc[curr.platform] ||
          curr.lastUpdatedAt > acc[curr.platform].lastUpdatedAt
        ) {
          acc[curr.platform] = curr;
        }
        return acc;
      },
      {} as Record<string, any>,
    );

    return {
      status: 'ok',
      permissions: latestByPlatform,
      lastUpdatedAt: records[0].lastUpdatedAt, // most recent overall
    };
  }

  async getPermissionsForPlatform(
    userId: string,
    platform: PermissionPlatform,
  ) {
    const record = await this.prisma.appPermission.findUnique({
      where: {
        userId_platform: { userId, platform },
      },
    });

    if (!record) {
      return {
        platform,
        exists: false,
        permissions: null,
        message: `No permissions configured for ${platform}`,
      };
    }

    return {
      platform,
      exists: true,
      permissions: {
        usageStats: record.usageStats,
        accessibility: record.accessibility,
        overlay: record.overlay,
        notificationListener: record.notificationListener,
        allGranted: record.allGranted,
        lastUpdatedAt: record.lastUpdatedAt,
      },
    };
  }

  // Service – updated signature
  async updateAppPermissions(
    userId: string,
    permissionId: string,
    dto: UpdateAppPermissionsDto,
  ) {
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('No fields provided for update');
    }

    const existing = await this.prisma.appPermission.findUnique({
      where: { id: permissionId },
    });

    if (!existing) {
      throw new NotFoundException(
        `Permission record with id ${permissionId} not found`,
      );
    }

    if (existing.userId !== userId) {
      throw new ForbiddenException('You do not own this permission record');
    }

    const updateData: any = {};

    if (dto.usageStats !== undefined) updateData.usageStats = dto.usageStats;
    if (dto.accessibility !== undefined)
      updateData.accessibility = dto.accessibility;
    if (dto.overlay !== undefined) updateData.overlay = dto.overlay;
    if (dto.notificationListener !== undefined)
      updateData.notificationListener = dto.notificationListener;
    if (dto.allGranted !== undefined) updateData.allGranted = dto.allGranted;

    return this.prisma.appPermission.update({
      where: { id: permissionId },
      data: updateData,
    });
  }

  async deleteAppPermissions(userId: string, permissionId: string) {
    const permission = await this.prisma.appPermission.findUnique({
      where: { id: permissionId },
    });

    if (!permission) {
      throw new NotFoundException(
        `Permission record with ID ${permissionId} not found`,
      );
    }

    if (permission.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to delete this record',
      );
    }

    await this.prisma.appPermission.delete({
      where: { id: permissionId },
    });

    return {
      message: 'Permission record deleted successfully',
      deletedId: permissionId,
      platform: permission.platform,
    };
  }

  // Optional: Delete by platform (alternative if you prefer this style)
  async deleteAppPermissionsByPlatform(
    userId: string,
    platform: PermissionPlatform,
  ) {
    const permission = await this.prisma.appPermission.findUnique({
      where: {
        userId_platform: {
          userId,
          platform,
        },
      },
    });

    if (!permission) {
      throw new NotFoundException(
        `No permission record found for platform ${platform}`,
      );
    }

    await this.prisma.appPermission.delete({
      where: { id: permission.id },
    });

    return {
      message: 'Permission record deleted successfully',
      deletedId: permission.id,
      platform,
    };
  }
}
