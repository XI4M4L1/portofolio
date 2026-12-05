import { existsSync, writeFileSync } from 'node:fs';

if (existsSync('.env')) {
  process.loadEnvFile('.env');
}

const config = {
  serviceId: process.env.EMAILJS_SERVICE_ID ?? '',
  templateId: process.env.EMAILJS_TEMPLATE_ID ?? '',
  publicKey: process.env.EMAILJS_PUBLIC_KEY ?? '',
};

writeFileSync(
  'src/app/email-config.generated.ts',
  `export const emailConfig = ${JSON.stringify(config)} as const;\n`,
);
