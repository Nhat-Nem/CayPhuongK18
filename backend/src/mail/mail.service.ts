import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { Resend } from 'resend'

@Injectable()
export class MailService {
    private resend = new Resend(process.env.RESEND_API_KEY)

    async sendRestaurantBookingConfirmation(email: string, name: string) {
        const { data, error } = await this.resend.emails.send ({
            from: 'Cay Phuong <onboarding@resend.dev>',
            to: email,
            subject: 'Xác nhận yêu cầu đặt bàn - Cây Phượng K18',
            html:`
                <h2>Xin Chào ${name}!</h2>
                <p>Cây Phượng K18 đã tiếp nhận yêu cầu đặt bàn của bạn.</p>
                <p>Nhân viên sẽ liên hệ bạn để xác nhận thông tin đặt bàn.</p>
                <p>Cảm ơn bạn đã lựa chọn tin tưởng Cây Phượng K18!</p>
            `
        })

        if (error) {
            throw new InternalServerErrorException(error.message)
        }

        return data
    }

    async sendHotelBookingConfirmation(email: string, name: string) {
        const { data, error } = await this.resend.emails.send ({
            from: 'Cay Phuong <onboarding@resend.dev>',
            to: email,
            subject: 'Xác nhận yêu cầu đặt bàn - Cây Phượng K18',
            html:`
                <h2>Xin Chào ${name}!</h2>
                <p>Cây Phượng K18 đã tiếp nhận yêu cầu đặt phòng của bạn.</p>
                <p>Nhân viên sẽ liên hệ bạn để xác nhận tình trạng phòng và thông tin đặt phòng.</p>
                <p>Cảm ơn bạn đã lựa chọn tin tưởng Cây Phượng K18!</p>
            `
        })

        if (error) {
            throw new InternalServerErrorException(error.message)
        }

        return data
    }
}   
