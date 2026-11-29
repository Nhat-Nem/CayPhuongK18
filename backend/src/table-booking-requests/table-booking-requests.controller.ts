import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { TableBookingRequestsService } from './table-booking-requests.service';
import { CreateTableBookingRequestDto } from './dto/create-table-booking-request.dto';
import { UpdateTableBookingStatusDto } from './dto/update-table-booking-status.dto';
import { QueryTableBookingRequestDto } from './dto/query-table-booking-request.dto';

@Controller('table-booking-requests')
export class TableBookingRequestsController {
    constructor(
        private readonly tableBookingRequestService: TableBookingRequestsService
    ) {}

    @Get()
    findAll(@Query() query: QueryTableBookingRequestDto) {
        return this.tableBookingRequestService.findAll(query)
    }

    @Post()
    create(@Body() dto: CreateTableBookingRequestDto) {
        return this.tableBookingRequestService.create(dto)
    }

    @Patch(':id')
    updateStatus(@Param('id') id: string, @Body() dto: UpdateTableBookingStatusDto) {
        return this.tableBookingRequestService.updateStatus(id, dto)
    }
}
