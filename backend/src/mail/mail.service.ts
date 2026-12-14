
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { google } from 'googleapis';

@Injectable()
export class MailService {
    private getGmailClient() {
        const {
            GMAIL_CLIENT_ID,
            GMAIL_CLIENT_SECRET,
            GMAIL_REDIRECT_URI,
            GMAIL_REFRESH_TOKEN,
        } = process.env;

        const mailUser = process.env.MAIL_USER;

        if (
            !GMAIL_CLIENT_ID ||
            !GMAIL_CLIENT_SECRET ||
            !GMAIL_REDIRECT_URI ||
            !GMAIL_REFRESH_TOKEN ||
            !mailUser
        ) {
            throw new Error('Thiếu cấu hình Gmail API trong environment variables.');
        }

        const oauth2Client = new google.auth.OAuth2(
            GMAIL_CLIENT_ID,
            GMAIL_CLIENT_SECRET,
            GMAIL_REDIRECT_URI,
        );

        oauth2Client.setCredentials({
            refresh_token: GMAIL_REFRESH_TOKEN,
        });

        return {
            gmail: google.gmail({
                version: 'v1',
                auth: oauth2Client,
            }),
            mailUser,
        };
    }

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

    private createRawEmail(
        from: string,
        to: string,
        subject: string,
        html: string,
    ): string {
        if (/[\r\n]/.test(from) || /[\r\n]/.test(to)) {
            throw new Error('Email không hợp lệ.');
        }

        const encodedSubject = Buffer.from(subject, 'utf-8').toString('base64');

        const encodedHtml = Buffer.from(html, 'utf-8').toString('base64');

        // Chia dòng theo chuẩn MIME
        const formattedHtml = encodedHtml.match(/.{1,76}/g)?.join('\r\n') ?? '';

        const rawEmail = [
            `From: =?UTF-8?B?${Buffer.from('Cây Phượng K18').toString('base64')}?= <${from}>`,
            `To: ${to}`,
            `Subject: =?UTF-8?B?${encodedSubject}?=`,
            'MIME-Version: 1.0',
            'Content-Type: text/html; charset=UTF-8',
            'Content-Transfer-Encoding: base64',
            '',
            formattedHtml,
        ].join('\r\n');

        return Buffer.from(rawEmail)
            .toString('base64')
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');
    }

    // Gửi email qua Gmail API
    private async sendEmail(
        email: string,
        subject: string,
        html: string,
    ) {
        const { gmail, mailUser } = this.getGmailClient();

        const raw = this.createRawEmail(
            mailUser,
            email,
            subject,
            html,
        );

        return gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw,
            },
        });
    }

    async sendRestaurantBookingConfirmation(email: string, name: string) {
        try {
            return await this.sendEmail(
                email,
                'Xác nhận yêu cầu đặt bàn - Cây Phượng K18',
                this.getEmailTemplate(
                    name,
                    'Cây Phượng K18 đã tiếp nhận yêu cầu đặt bàn của bạn.',
                ),
            );
        } catch (error) {
            console.error('Gmail API Error:', error);

            throw new InternalServerErrorException(
                'Không thể gửi email đặt bàn.',
            );
        }
    }

    async sendHotelBookingConfirmation(email: string, name: string) {
        try {
            return await this.sendEmail(
                email,
                'Xác nhận yêu cầu đặt phòng - Cây Phượng K18',
                this.getEmailTemplate(
                    name,
                    'Cây Phượng K18 đã tiếp nhận yêu cầu đặt phòng của bạn.',
                ),
            );
        } catch (error) {
            console.error('Gmail API Error:', error);

            throw new InternalServerErrorException(
                'Không thể gửi email xác nhận đặt phòng.',
            );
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
