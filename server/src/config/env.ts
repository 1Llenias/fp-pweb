import 'dotenv/config';

const nodeEnv =
  process.env.NODE_ENV === 'production' || process.env.NODE_ENV === 'test'
    ? process.env.NODE_ENV
    : 'development';

const parsedPort = Number(process.env.PORT ?? 5000);
const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 5000;

const corsOriginRaw = process.env.CORS_ORIGIN ?? 'http://localhost:5173';

export const env = {
  NODE_ENV: nodeEnv,
  PORT: port,
  CORS_ORIGIN: corsOriginRaw,
  DATABASE_URL: process.env.DATABASE_URL,
  DIRECT_URL: process.env.DIRECT_URL,
  JWT_SECRET: process.env.JWT_SECRET ?? 'dev-secret-change-me-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ?? '7d',
  // Automated Overdue Reminder (D, P1)
  DISCORD_WEBHOOK_URL: process.env.DISCORD_WEBHOOK_URL?.trim() || undefined,
  REMINDER_ENABLED: (process.env.REMINDER_ENABLED ?? 'true') !== 'false',
  REMINDER_CRON: process.env.REMINDER_CRON ?? '0 8 * * *',
  REMINDER_TZ: process.env.REMINDER_TZ ?? 'Asia/Jakarta',
  corsOrigins: corsOriginRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
} as const;
