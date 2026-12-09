import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load local apps/api/.env or root .env if present
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z
    .string()
    .default('postgresql://postgres:postgres@localhost:5432/railverse_3d?schema=public'),
  ALLOW_DEMO_DB_FALLBACK: z
    .string()
    .transform((v) => v === 'true')
    .default('true'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('railverse-dev-access-secret-minimum-32-chars'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('railverse-dev-refresh-secret-minimum-32-chars'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  RAILWAY_PROVIDER: z.enum(['demo', 'irctc']).default('demo'),
  PAYMENT_PROVIDER: z.enum(['mock', 'razorpay']).default('mock'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid API environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

if (
  parsed.data.NODE_ENV === 'production' &&
  (parsed.data.JWT_ACCESS_SECRET.startsWith('railverse-dev-') ||
    parsed.data.JWT_REFRESH_SECRET.startsWith('railverse-dev-'))
) {
  console.error(
    'SECURITY ERROR: Default development JWT secrets are forbidden when NODE_ENV=production.'
  );
  process.exit(1);
}

export const env = parsed.data;
export type AppEnv = typeof env;
