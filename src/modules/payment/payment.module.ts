import { Module } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { PaymentController } from './payment.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { FreemiumChecker } from '../../common/helpers/freemium-checker.helper';

@Module({
  controllers: [PaymentController],
  providers: [PaymentService, PrismaService, FreemiumChecker],
  exports: [PaymentService, FreemiumChecker],
})
export class PaymentModule {}