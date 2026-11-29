import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { RoomBookingRequestsService } from './room-booking-requests.service';
import { CreateRoomBookingRequestDto } from './dto/create-room-booking-request.dto';
import { UpdateRoomBookingRequestStatusDto } from './dto/update-room-booking-request-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../user/entities/user.entity';
import { QueryRoomBookingRequestDto } from './dto/query-room-booking-request.dto';

@Controller('room-booking-requests')
export class RoomBookingRequestsController {
    constructor(
        private readonly roomBookingService: RoomBookingRequestsService
    ) {}

    @Get()
    findAll(@Query() query: QueryRoomBookingRequestDto) {
        return this.roomBookingService.findAll(query)
    }

    @Post() 
    create(@Body() dto: CreateRoomBookingRequestDto) {
        return this.roomBookingService.create(dto)
    }

    @Patch(":id")
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN, UserRole.STAFF)
    update(@Param('id') id: string, @Body() dto: UpdateRoomBookingRequestStatusDto) {
        return this.roomBookingService.updateStatus(id, dto.status)
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    remove(@Param('id') id: string) {
        return this.roomBookingService.remove(id)
    }
}
