import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { WalkInLogger } from './walk-in-visits.logger';
import { InjectRepository } from '@nestjs/typeorm';
import { WalkInVisit } from './entities/walk-in-visit.entity';
import { Repository } from 'typeorm';
import { CreateWalkInVisitDto } from './dto/create-walk-in-visit.dto';
import { QueryWalkInVisitDto } from './dto/query-walk-in-visit.dto';

@Injectable()
export class WalkInVisitsService {
    constructor(
        private readonly walkInLogger: WalkInLogger,

        @InjectRepository(WalkInVisit)
        private readonly walkInVisitRepository: Repository<WalkInVisit>
    ) {}

    // Lấy thời gian hiện tại
    private getCurrentTime() {
        return new Date().toLocaleString("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh"
        })
    }

    // tim het
    async findAll(query: QueryWalkInVisitDto) {
        const page = query.page || 1
        const limit = Math.min(query.limit || 10, 100)

        const [items, total] = await this.walkInVisitRepository.findAndCount({
            order: { createdAt: "DESC" },
            skip: (page - 1) * limit,
            take: limit
        })

        return {
            deta: items,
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

    // update
    async update(id: string, data: { status?: string }) {
        const visit = await this.walkInVisitRepository.findOneBy({ id })

        if (!visit) {
            throw new NotFoundException("Không tìm thấy lượt khách")
        }

        if (data.status !== undefined) {
            const allowedStatuses = [`PENDING`, `SERVING`, 'COMPLETED']

            if (!allowedStatuses.includes(data.status)) {
                throw new BadRequestException("Trạng thái không hợp lệ")
            }

            const oldStatus = visit.status

            visit.status = data.status

            const result = await this.walkInVisitRepository.save(visit)

            this.walkInLogger.log(`Update walk in visit ID ${id} status from ${oldStatus} to ${data.status} successfully at ${this.getCurrentTime()}`)

            return result
        }

        return visit
    }

    // xoa
    async remove(id: string) {
        const result = await this.walkInVisitRepository.delete(id)

        if (!result.affected) {
            throw new NotFoundException("Không tìm thấy lượt khách")
        }

        this.walkInLogger.log(`Delete walk in visit ID ${id} successfully at ${this.getCurrentTime()}`)

        return { message: "Xoá thành công" }
    }

    // tao
    async create(dto: CreateWalkInVisitDto) {
        if (dto.serviceType === "ROOM" && !dto.roomId) {
            throw new BadRequestException("Vui lòng chọn phòng")
        }

        if (dto.serviceType === "RESTAURANT" && dto.roomId) {
            throw new BadRequestException("Nhà hàng không cần chọn phòng")
        }

        const visit = this.walkInVisitRepository.create({
            ...dto,
            roomId: dto.serviceType === "ROOM" ? dto.roomId : null
        })

        const result = await this.walkInVisitRepository.save(visit)

        this.walkInLogger.log(`Create Walk In Visit successfully at ${this.getCurrentTime()}`)
        
        return result
    }
}
