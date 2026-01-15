import { Module } from '@nestjs/common';
import { AppBlockingController } from './app-blocking.controller';
import { AppBlockingService } from './app-blocking.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [AppBlockingController],
  providers: [AppBlockingService],
  exports: [AppBlockingService],
})
export class AppBlockingModule {}