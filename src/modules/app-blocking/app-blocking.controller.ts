// src/modules/app-blocking/app-blocking.controller.ts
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
  BadRequestException,
  Patch,
} from '@nestjs/common';

import { AppBlockingService } from './app-blocking.service';
import { AddRestrictedAppDto } from './dto/add-restricted-app.dto';
import { UpdateRestrictedAppDto } from './dto/update-restricted-app.dto';
import { CheckAppAccessDto } from './dto/check-app-access.dto';
import { CompleteBreathingDto } from './dto/complete-breathing.dto';
import { RecordAppUsageDto } from './dto/record-app-usage.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { BulkAddRestrictedAppsDto } from './dto/bulk-add-restricted-apps.dto';
import {
  AppPermissionsDto,
  UpdateAppPermissionsDto,
} from './dto/app-permissions.dto';
import { PermissionPlatform } from '@prisma/client';
import { UpdateAppEnabledDto } from './dto/update-enable';

@Controller('app-blocking')
@UseGuards(JwtAuthGuard)
export class AppBlockingController {
  constructor(private readonly appBlockingService: AppBlockingService) {}

  @Post('restricted-apps')
  async addRestrictedApp(
    @Request() req,
    @Body() addRestrictedAppDto: AddRestrictedAppDto,
  ) {
    return this.appBlockingService.addRestrictedApp(
      req.user.id,
      addRestrictedAppDto,
    );
  }

  @Get('restricted-apps')
  async getRestrictedApps(
    @Request() req,
    @Query('includeDisabled') includeDisabled?: string,
  ) {
    const include = includeDisabled === 'true';
    return this.appBlockingService.getRestrictedApps(req.user.id, include);
  }

  @Put('restricted-apps/:id')
  async updateRestrictedApp(
    @Request() req,
    @Param('id') restrictedAppId: string,
    @Body() updateRestrictedAppDto: UpdateRestrictedAppDto,
  ) {
    return this.appBlockingService.updateRestrictedApp(
      req.user.id,
      restrictedAppId,
      updateRestrictedAppDto,
    );
  }

  @Delete('restricted-apps/:id')
  async deleteRestrictedApp(
    @Request() req,
    @Param('id') restrictedAppId: string,
  ) {
    return this.appBlockingService.deleteRestrictedApp(
      req.user.id,
      restrictedAppId,
    );
  }

  @Post('apps')
  async bulkAddApps(@Request() req, @Body() dto: BulkAddRestrictedAppsDto) {
    return this.appBlockingService.bulkAddRestrictedApps(req.user.id, dto);
  }

  @Patch('restricted-apps/:id/toggle')
  async toggleAppEnabled(
    @Request() req,
    @Param('id') restrictedAppId: string,
    @Body() updateEnabledDto: UpdateAppEnabledDto,
  ) {
    return this.appBlockingService.toggleAppEnabled(
      req.user.id,
      restrictedAppId,
      updateEnabledDto.isEnabled,
    );
  }

  @Get('apps')
  async getApps(
    @Request() req,
    @Query('page') pageStr: string = '1',
    @Query('limit') limitStr: string = '20',
  ) {
    const page = parseInt(pageStr, 10);
    const limit = parseInt(limitStr, 10);

    // Basic validation
    if (isNaN(page) || page < 1) {
      throw new BadRequestException('Page must be a positive integer');
    }
    if (isNaN(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException('Limit must be between 1 and 100');
    }

    return this.appBlockingService.getBlockedAppsSimple(
      req.user.id,
      page,
      limit,
    );
  }

  @Post('check-access')
  async checkAppAccess(
    @Request() req,
    @Body() checkAppAccessDto: CheckAppAccessDto,
  ) {
    return this.appBlockingService.checkAppAccess(
      req.user.id,
      checkAppAccessDto.packageName,
    );
  }

  @Get('breathing-exercises')
  async getBreathingExercises(
    @Request() req,
    @Query('restrictedAppId') restrictedAppId?: string,
  ) {
    return this.appBlockingService.getBreathingExercises(
      req.user.id,
      restrictedAppId,
    );
  }

  @Post('complete-breathing')
  async completeBreathing(
    @Request() req,
    @Body() completeBreathingDto: CompleteBreathingDto,
  ) {
    return this.appBlockingService.completeBreathing(
      req.user.id,
      completeBreathingDto,
    );
  }

  @Post('record-usage')
  async recordAppUsage(
    @Request() req,
    @Body() recordAppUsageDto: RecordAppUsageDto,
  ) {
    return this.appBlockingService.recordAppUsage(
      req.user.id,
      recordAppUsageDto,
    );
  }

  @Get('statistics')
  async getAppStatistics(
    @Request() req,
    @Query('restrictedAppId') restrictedAppId?: string,
  ) {
    return this.appBlockingService.getAppStatistics(
      req.user.id,
      restrictedAppId,
    );
  }

  @Post('cleanup-sessions')
  async cleanupExpiredSessions() {
    return this.appBlockingService.cleanupExpiredSessions();
  }

  // ────────────────────────────────────────────────
  //  PERMISSIONS
  // ────────────────────────────────────────────────

  @Post('permissions')
  async upsertPermissions(@Request() req, @Body() dto: AppPermissionsDto) {
    return this.appBlockingService.upsertAppPermissions(req.user.id, dto);
  }

  @Get('permissions')
  async getCurrentPermissions(@Request() req) {
    return this.appBlockingService.getLatestAppPermissions(req.user.id);
  }

  @Get('permissions/:platform')
  async getPermissionsForPlatform(
    @Request() req,
    @Param('platform') platform: PermissionPlatform,
  ) {
    return this.appBlockingService.getPermissionsForPlatform(
      req.user.id,
      platform,
    );
  }
  // Controller
  @Patch('permissions/:id')
  async updatePermissions(
    @Request() req,
    @Param('id') id: string,
    @Body() dto: UpdateAppPermissionsDto,
  ) {
    return this.appBlockingService.updateAppPermissions(req.user.id, id, dto);
  }

  @Delete('permissions/:id')
  async deletePermissions(@Request() req, @Param('id') id: string) {
    return this.appBlockingService.deleteAppPermissions(req.user.id, id);
  }
}
