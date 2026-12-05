import { InjectionToken } from '@angular/core';
import { emailConfig } from './email-config.generated';

export interface EmailConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
}

export const EMAIL_CONFIG = new InjectionToken<EmailConfig>('EMAIL_CONFIG', {
  providedIn: 'root',
  factory: () => emailConfig,
});
