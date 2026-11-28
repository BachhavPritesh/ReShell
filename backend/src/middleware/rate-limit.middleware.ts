import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env';

const skip = () => env.isTest;

const rateLimitHandler = (
  _req: unknown,
  res: { status: (code: number) => { json: (body: unknown) => void } },
): void => {
  res.status(429).json({
    success: false,
    message: 'Too many requests. Please try again later.',
    errors: [],
  });
};

export const apiLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip,
  handler: rateLimitHandler,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.isProduction ? 25 : 1000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip,
  handler: rateLimitHandler,
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.isProduction ? 30 : 1000,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip,
  handler: rateLimitHandler,
});
