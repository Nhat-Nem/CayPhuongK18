import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { TableBookingRequest, TableBookingStatus } from './entities/table-booking-request.entity';
import { Repository } from 'typeorm';
import { CreateTableBookingRequestDto } from './dto/create-table-booking-request.dto';
import { TableBookingLogger } from './table-booking-requests.logger';
import { UpdateTableBookingStatusDto } from './dto/update-table-booking-status.dto';
import { QueryTableBookingRequestDto } from './dto/query-table-booking-request.dto';
import { MailService } from '../mail/mail.service';
@Injectable()
export class TableBookingRequestsService {
    constructor(
        private readonly tableBookingLogger: TableBookingLogger,
        private readonly mailService: MailService,

        @InjectRepository(TableBookingRequest)
        private readonly tableBookingRequestRepository: Repository<TableBookingRequest>
    ) {}

    // Lấy thời gian hiện tại
    private getCurrentTime() {
        return new Date().toLocaleString("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh"
        })
    }

    // Lấy all booking
    async findAll(query: QueryTableBookingRequestDto) {
        const page = query.page || 1
        const limit = Math.min(query.limit || 10, 100)

        const [items, total] = await this.tableBookingRequestRepository.findAndCount({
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

    // Tạo Table Booking Request
    async create(dto: CreateTableBookingRequestDto) {
        const request = this.tableBookingRequestRepository.create({
            ...dto, status: TableBookingStatus.PENDING
        })

        const result = await this.tableBookingRequestRepository.save(request)

        this.tableBookingLogger.log(`Create Table Booking Request ID ${result.id} successfully at ${this.getCurrentTime()}`)

        // Send mail
        try {
            if (result.customerEmail) {
                await this.mailService.sendRestaurantBookingConfirmation(
                    result.customerEmail,
                    result.customerName,
                );

                this.tableBookingLogger.log(
                    `Send restaurant booking confirmation email successfully to ${result.customerEmail}`,
                );
            } else {
                this.tableBookingLogger.warn(
                    `Customer email is empty. Skip sending email for booking ID ${result.id}`,
                );
            }
        } catch (error) {
            this.tableBookingLogger.error(
                `Failed to send booking email: ${
                    error instanceof Error ? error.message : String(error)
                }`,
            );
        }

        return result
    }

    // update trang thai
    async updateStatus(id: string, dto: UpdateTableBookingStatusDto) {
        const request = await this.tableBookingRequestRepository.findOne({
            where: { id }
        })

        if (!request) {
            throw new NotFoundException("Table Booking Request Not Found")
        }

        const oldStatus = request.status

        request.status = dto.status

        const result = await this.tableBookingRequestRepository.save(request)

        this.tableBookingLogger.log(`Update Table Booking Request ID ${id} status from ${oldStatus} to ${dto.status} at ${this.getCurrentTime()}`)

        return result
    }
}
