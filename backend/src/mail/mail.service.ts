import { Injectable, InternalServerErrorException } from '@nestjs/common';
import * as nodemailer from 'nodemailer'

@Injectable()
export class MailService {
    private transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
            user: process.env.MAIL_USER,
            pass: process.env.MAIL_PASSWORD
        }
    })

    async sendRestaurantBookingConfirmation(email: string, name: string) {
        try {
            return await this.transporter.sendMail({
                from: `"Cây Phượng K18" <${process.env.MAIL_USER}>`,
                to: email,
                subject: "Xác nhận yêu cầu đặt bàn - Cây Phượng K18",
                html: `
                    <h2>Xin chào ${this.escapeHtml(name)}!</h2>
                    <p>Cây Phượng K18 đã tiếp nhận yêu cầu đặt bàn của bạn.</p>
                    <p>Nhân viên sẽ liên hệ bạn để xác nhận thông tin đặt bàn.</p>
                    <p>Cảm ơn bạn đã tin tưởng lựa chọn Cây Phượng K18!</p>
                `
            })
        } catch (error) {
            throw new InternalServerErrorException("Không thể gửi email đặt bàn")
        }
    }

    async sendHotelBookingConfirmation(email: string, name: string) {
        try {
            return await this.transporter.sendMail({
                from: `"Cây Phượng K18" <${process.env.MAIL_USER}>`,
                to: email,
                subject: 'Xác nhận yêu cầu đặt phòng - Cây Phượng K18',
                html: `
                    <h2>Xin chào ${this.escapeHtml(name)}!</h2>
                    <p>Cây Phượng K18 đã tiếp nhận yêu cầu đặt phòng của bạn.</p>
                    <p>Nhân viên sẽ liên hệ bạn để xác nhận tình trạng phòng và thông tin đặt phòng.</p>
                    <p>Cảm ơn bạn đã tin tưởng lựa chọn Cây Phượng K18!</p>
                `,
            });
        } catch (error) {
            throw new InternalServerErrorException(
                'Không thể gửi email xác nhận đặt phòng.',
            );
        }
    }

    private escapeHtml(value: string): string {
        return value.replace(/[&<>"']/g, (char) => {
            const entities: Record<string, string> = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
            };

            return entities[char];
        });
    }
}   
