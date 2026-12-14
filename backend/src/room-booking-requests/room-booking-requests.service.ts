import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { RoomBookingRequest } from './entities/room-booking-request.entity';
import { Repository } from 'typeorm';
import { CreateRoomBookingRequestDto } from './dto/create-room-booking-request.dto';
import { RoomBookingLogger } from './room-booking-requests.logger';
import { RoomBookingRequestStatus } from './dto/update-room-booking-request-status.dto';
import { QueryRoomBookingRequestDto } from './dto/query-room-booking-request.dto';
import { MailService } from '../mail/mail.service';

@Injectable()
export class RoomBookingRequestsService {
    constructor(
        private readonly roomBookingLogger: RoomBookingLogger,
        private readonly mailService: MailService,

        @InjectRepository(RoomBookingRequest)
        private readonly roomBookingRequestRepository: Repository<RoomBookingRequest>
    ) {}

    // Lấy thời gian hiện tại
    private getCurrentTime() {
        return new Date().toLocaleString("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh"
        })
    }

    // Lay het
    async findAll(query: QueryRoomBookingRequestDto) {
        const page = query.page || 1
        const limit = Math.min(query.limit || 10, 100)

        const [items, total] = await this.roomBookingRequestRepository.findAndCount({
            order: { createdAt: "DESC" },
            skip: (page - 1) * limit,
            take: limit
        })

        return {
            data: items,
            meta: {
                total, 
                page,
                limit,
                totalPages: Math.ceil(total / limit),
                hasNextPage: page < Math.ceil(total / limit),
                hasPreviousPage: page > 1
            }
        }
    }

    // Tao 
    async create(dto: CreateRoomBookingRequestDto) {
        const request = this.roomBookingRequestRepository.create({
            ...dto,
            status: "PENDING"
        })

        const result = await this.roomBookingRequestRepository.save(request)

        this.roomBookingLogger.log(`Create room booking request successfully at ${this.getCurrentTime()}`)

        // Send mail
        try {
            if (result.customerEmail) {
                await this.mailService.sendHotelBookingConfirmation(
                    result.customerEmail,
                    result.customerName,
                );

                this.roomBookingLogger.log(
                    `Send hotel booking confirmation email successfully to ${result.customerEmail}`,
                );
            } else {
                this.roomBookingLogger.warn(
                    `Customer email is empty. Skip sending email for booking ID ${result.id}`,
                );
            }
        } catch (error) {
            this.roomBookingLogger.error(
                `Failed to send booking email: ${
                    error instanceof Error ? error.message : String(error)
                }`,
            );
        }
        
        return result
    }

    // Cap nhat trang thai
    async updateStatus(id: string, status: RoomBookingRequestStatus) {
        const request = await this.roomBookingRequestRepository.findOneBy({ id })
        
        if (!request) {
            throw new NotFoundException("This Booking Request Not Found")
        }

        if (
            request.status === RoomBookingRequestStatus.COMPLETED || 
            request.status === RoomBookingRequestStatus.CANCELLED
        ) {
            throw new BadRequestException(`Cannot update booking request because its status is ${request.status} (LOCKED)`)
        }

        request.status = status

        const result = await this.roomBookingRequestRepository.save(request)

        this.roomBookingLogger.log(`Update room booking request ${id} status to ${status} successfully at ${this.getCurrentTime()}`)
    
        return result
    }

    // Xoa yeu cau
    async remove(id: string) {
        const request = await this.roomBookingRequestRepository.findOneBy({ id })

        if (!request) {
            throw new NotFoundException("This Request Booking Not Found")
        }

        await this.roomBookingRequestRepository.remove(request)

        this.roomBookingLogger.log(`Delete room booking request ${id} successfully at ${this.getCurrentTime()}`)

        return { message: "Delete booking request successfully" }
    }
}
