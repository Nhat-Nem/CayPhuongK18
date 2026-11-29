import { Injectable, NotFoundException } from '@nestjs/common';
import { ReviewsLogger } from './reviews.logger';
import { InjectRepository } from '@nestjs/typeorm';
import { Review } from './entities/review.entity';
import { Repository } from 'typeorm';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewFeatureDto } from './dto/update-review-featured.dto';
import { QueryReviewDto } from './dto/query-review.dto';

@Injectable()
export class ReviewsService {
    constructor(
        private readonly reviewLogger: ReviewsLogger,

        @InjectRepository(Review)
        private readonly reviewRepository: Repository<Review>
    ) {}

    // Lấy thời gian hiện tại
    private getCurrentTime() {
        return new Date().toLocaleString("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh"
        })
    }

    // Lay het
    async findAll(query: QueryReviewDto) {
        const page = query.page || 1
        const limit = Math.min(query.limit || 10, 100)

        const [items, total] = await this.reviewRepository.findAndCount({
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

    // Tao review
    async create(dto: CreateReviewDto) {
        const review = this.reviewRepository.create(dto)

        const result = await this.reviewRepository.save(review)

        this.reviewLogger.log(`Create review ID ${result.id} successfully at ${this.getCurrentTime()}`)

        return result
    }

    // Xoa danh gia
    async remove(id: string) {
        const review = await this.reviewRepository.findOne({
            where: { id }
        })

        if (!review) {
            throw new NotFoundException("No reviews found")
        }

        await this.reviewRepository.remove(review)

        this.reviewLogger.log(`Delete review ID ${id} successfullt at ${this.getCurrentTime()}`)
        
        return { message: "Xoa danh gia thanh cong" }
    }

    // Bat tat hien thi danh gia
    async updateFeatured(id: string, dto: UpdateReviewFeatureDto) {
        const review = await this.reviewRepository.findOne({
            where: { id }
        })

        if (!review) {
            throw new NotFoundException("No reviews found")
        }

        const oldStatus = review.isFeatured

        review.isFeatured = dto.isFeatured

        const result = await this.reviewRepository.save(review)

        this.reviewLogger.log(`Update feature status of review ID ${id} from ${oldStatus} to ${dto.isFeatured} successfully at ${this.getCurrentTime()}`)
        
        return review
    }

    // Tim danh gia
    async findFeatured() {
        return this.reviewRepository.find({
            where: { isFeatured: true },
            order: { createdAt: "DESC" }
        })
    }
}
