import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly apiKey: string;
  private readonly fromEmail: string;

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('EMAIL_API_KEY') || '';
    this.fromEmail = this.configService.get<string>('EMAIL_FROM') || 'noreply@amatracker.com';
  }

  async sendEmail(options: EmailOptions): Promise<void> {
    if (!this.apiKey) {
      this.logger.warn('Email API key not configured. Skipping email send.');
      return;
    }

    try {
      // Using Resend API
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: this.fromEmail,
          to: options.to,
          subject: options.subject,
          html: options.html,
          text: options.text,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        this.logger.error(`Failed to send email: ${error}`);
        throw new Error(`Email send failed: ${error}`);
      }

      this.logger.log(`Email sent successfully to ${options.to}`);
    } catch (error) {
      this.logger.error('Error sending email', error);
      throw error;
    }
  }

  async sendAlertEmail(
    to: string,
    alertType: string,
    asin: string,
    message: string,
  ): Promise<void> {
    const subject = this.getAlertSubject(alertType, asin);
    const html = this.getAlertHtml(alertType, asin, message);

    await this.sendEmail({
      to,
      subject,
      html,
      text: message,
    });
  }

  private getAlertSubject(alertType: string, asin: string): string {
    const typeMap: Record<string, string> = {
      buybox_change: 'Buy Box Changed',
      price_decrease: 'Price Drop Alert',
      price_increase: 'Price Increase Alert',
      stock_change: 'Stock Status Changed',
      new_seller: 'New Seller Alert',
    };

    const typeLabel = typeMap[alertType] || 'Alert';
    return `[AMA Tracker] ${typeLabel} for ASIN ${asin}`;
  }

  private getAlertHtml(alertType: string, asin: string, message: string): string {
    const colors = {
      buybox_change: '#E47911',
      price_decrease: '#067D62',
      price_increase: '#C7511F',
      stock_change: '#E47911',
      new_seller: '#131A22',
    };

    const color = colors[alertType] || '#131A22';

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #131A22; color: white; padding: 20px; text-align: center; }
            .content { background-color: #f7f8fa; padding: 20px; border-radius: 8px; margin-top: 20px; }
            .alert-box { background-color: white; border-left: 4px solid ${color}; padding: 15px; margin: 15px 0; }
            .asin { font-weight: bold; color: #E47911; }
            .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
            .button { display: inline-block; background-color: #E47911; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; margin-top: 15px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>AMA Tracker</h1>
            </div>
            <div class="content">
              <div class="alert-box">
                <p>${message}</p>
              </div>
              <p>ASIN: <span class="asin">${asin}</span></p>
              <a href="http://localhost:3000/history" class="button">View in AMA Tracker</a>
            </div>
            <div class="footer">
              <p>You received this email because you have enabled email notifications for this alert type.</p>
              <p>To unsubscribe, visit your <a href="http://localhost:3000/settings">Settings</a> page.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }
}
