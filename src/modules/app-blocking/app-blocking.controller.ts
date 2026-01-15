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
} from '@nestjs/common';

import { AppBlockingService } from './app-blocking.service';
import { AddRestrictedAppDto } from './dto/add-restricted-app.dto';
import { UpdateRestrictedAppDto } from './dto/update-restricted-app.dto';
import { CheckAppAccessDto } from './dto/check-app-access.dto';
import { CompleteBreathingDto } from './dto/complete-breathing.dto';
import { RecordAppUsageDto } from './dto/record-app-usage.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';

@Controller('app-blocking')
@UseGuards(JwtAuthGuard)
export class AppBlockingController {
  constructor(private readonly appBlockingService: AppBlockingService) {}


  @Post('restricted-apps')
  async addRestrictedApp(@Request() req, @Body() addRestrictedAppDto: AddRestrictedAppDto) {
    return this.appBlockingService.addRestrictedApp(req.user.id, addRestrictedAppDto);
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
  async deleteRestrictedApp(@Request() req, @Param('id') restrictedAppId: string) {
    return this.appBlockingService.deleteRestrictedApp(req.user.id, restrictedAppId);
  }


  @Post('check-access')
  async checkAppAccess(@Request() req, @Body() checkAppAccessDto: CheckAppAccessDto) {
    return this.appBlockingService.checkAppAccess(req.user.id, checkAppAccessDto.packageName);
  }


  @Get('breathing-exercises')
  async getBreathingExercises(
    @Request() req,
    @Query('restrictedAppId') restrictedAppId?: string,
  ) {
    return this.appBlockingService.getBreathingExercises(req.user.id, restrictedAppId);
  }

 
  @Post('complete-breathing')
  async completeBreathing(
    @Request() req,
    @Body() completeBreathingDto: CompleteBreathingDto,
  ) {
    return this.appBlockingService.completeBreathing(req.user.id, completeBreathingDto);
  }

 
  @Post('record-usage')
  async recordAppUsage(@Request() req, @Body() recordAppUsageDto: RecordAppUsageDto) {
    return this.appBlockingService.recordAppUsage(req.user.id, recordAppUsageDto);
  }


  @Get('statistics')
  async getAppStatistics(
    @Request() req,
    @Query('restrictedAppId') restrictedAppId?: string,
  ) {
    return this.appBlockingService.getAppStatistics(req.user.id, restrictedAppId);
  }


  @Post('cleanup-sessions')
  async cleanupExpiredSessions() {
    return this.appBlockingService.cleanupExpiredSessions();
  }
}