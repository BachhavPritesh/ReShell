import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const booleanFromString = z.preprocess((value) => {
  if (typeof value === 'string') {
    return ['true', '1', 'yes', 'on'].includes(value.toLowerCase());
  }
  return value;
}, z.boolean());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  SERVER_URL: z.string().default('http://localhost:5000'),
  CORS_ORIGINS: z.string().default('*'),

  MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/resell'),
  TEST_MONGODB_URI: z.string().min(1).default('mongodb://127.0.0.1:27017/resell_test'),

  JWT_ACCESS_SECRET: z
    .string()
    .min(16)
    .default('dev-access-secret-change-me-please-1234567890'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16)
    .default('dev-refresh-secret-change-me-please-1234567890'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().positive().default(30),

  UPLOAD_DIR: z.string().default('uploads'),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(5),
  MAX_PRODUCT_IMAGES: z.coerce.number().int().positive().max(20).default(8),

  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),
  CLOUDINARY_FOLDER: z.string().default('resell'),

  SMTP_HOST: z.string().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: booleanFromString.default(false),
  SMTP_USER: z.string().default(''),
  SMTP_PASS: z.string().default(''),
  MAIL_FROM: z.string().default('ReSell <no-reply@resell.app>'),
  CLIENT_URL: z.string().default('http://localhost:8081'),

  ADMIN_NAME: z.string().default('ReSell Admin'),
  ADMIN_EMAIL: z.string().default('admin@resell.app'),
  ADMIN_PASSWORD: z.string().default('Admin@12345'),

  RATE_LIMIT_WINDOW_MINUTES: z.coerce.number().positive().default(15),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),

  EXPO_PUSH_ACCESS_TOKEN: z.string().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`  ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === 'production') {
  const insecureSecrets = [
    data.JWT_ACCESS_SECRET.startsWith('dev-'),
    data.JWT_REFRESH_SECRET.startsWith('dev-'),
    data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET,
  ];
  if (insecureSecrets.some(Boolean)) {
    throw new Error('JWT secrets must be strong, unique, and non-default in production.');
  }
}

export const env = Object.freeze({
  ...data,
  isDevelopment: data.NODE_ENV === 'development',
  isTest: data.NODE_ENV === 'test',
  isProduction: data.NODE_ENV === 'production',
  corsOrigins:
    data.CORS_ORIGINS.trim() === '*'
      ? '*'
      : data.CORS_ORIGINS.split(',')
          .map((origin) => origin.trim())
          .filter(Boolean),
  uploadDirAbsolute: data.UPLOAD_DIR,
  maxFileSizeBytes: data.MAX_FILE_SIZE_MB * 1024 * 1024,
});
