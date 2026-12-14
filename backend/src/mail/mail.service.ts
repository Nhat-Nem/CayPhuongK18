
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
    private transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
            user: process.env.MAIL_USER,
            pass: process.env.MAIL_PASSWORD,
        },
    });

    // Template email dùng chung
    private getEmailTemplate(name: string, message: string): string {
        return `
            <div style="
                max-width: 600px;
                margin: 0 auto;
                font-family: Arial, sans-serif;
                border: 1px solid #e5e5e5;
                border-radius: 10px;
                overflow: hidden;
            ">
                <div style="
                    background-color: #ffffff;
                    padding: 25px;
                    text-align: center;
                ">
                    <img
                        src="https://cay-phuong-k18.vercel.app/logo.png"
                        alt="Cây Phượng K18"
                        width="100"
                        style="display: block; margin: 0 auto;"
                    />

                    <h2 style="color: #276749;">
                        Cây Phượng K18
                    </h2>
                </div>

                <div style="padding: 25px; color: #333;">
                    <h3>Xin chào ${this.escapeHtml(name)}!</h3>

                    <p>${message}</p>

                    <p>
                        Nhân viên sẽ liên hệ bạn để xác nhận thông tin.
                    </p>

                    <p>
                        Cảm ơn bạn đã tin tưởng lựa chọn Cây Phượng K18!
                    </p>
                </div>

                <div style="
                    background-color: #f5f5f5;
                    padding: 15px;
                    text-align: center;
                    color: #777;
                    font-size: 12px;
                ">
                    © Cây Phượng K18 - Nhà hàng & Homestay
                </div>
            </div>
        `;
    }

    async sendRestaurantBookingConfirmation(email: string, name: string) {
        try {
            return await this.transporter.sendMail({
                from: `"Cây Phượng K18" <${process.env.MAIL_USER}>`,
                to: email,
                subject: 'Xác nhận yêu cầu đặt bàn - Cây Phượng K18',
                html: this.getEmailTemplate(
                    name,
                    'Cây Phượng K18 đã tiếp nhận yêu cầu đặt bàn của bạn.',
                ),
            });
        } catch (error) {
            console.log("SMTP Error: ", error)

            throw new InternalServerErrorException('Không thể gửi email đặt bàn.');
        }
    }

    async sendHotelBookingConfirmation(email: string, name: string) {
        try {
            return await this.transporter.sendMail({
                from: `"Cây Phượng K18" <${process.env.MAIL_USER}>`,
                to: email,
                subject: 'Xác nhận yêu cầu đặt phòng - Cây Phượng K18',
                html: this.getEmailTemplate(
                    name,
                    'Cây Phượng K18 đã tiếp nhận yêu cầu đặt phòng của bạn.',
                ),
            });
        } catch (error) {
            console.log("SMTP Error: ", error)

            throw new InternalServerErrorException('Không thể gửi email xác nhận đặt phòng.');
        }
    }

    private escapeHtml(value: string): string {
        const entities: Record<string, string> = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;',
        };

        return value.replace(/[&<>"']/g, (char) => entities[char]);
    }
}
