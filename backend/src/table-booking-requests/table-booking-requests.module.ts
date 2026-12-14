import { Module } from '@nestjs/common';
import { TableBookingRequestsController } from './table-booking-requests.controller';
import { TableBookingRequestsService } from './table-booking-requests.service';
import { TableBookingLogger } from './table-booking-requests.logger';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TableBookingRequest } from './entities/table-booking-request.entity';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([TableBookingRequest]),
    MailModule
  ],

  controllers: [TableBookingRequestsController],
  providers: [TableBookingRequestsService, TableBookingLogger]
})
export class TableBookingRequestsModule {}
