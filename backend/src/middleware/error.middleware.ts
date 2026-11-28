import type { ErrorRequestHandler, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import multer from 'multer';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { ApiError, type ApiErrorDetail } from '../utils/ApiError';

export const notFound: RequestHandler = (req, _res, next) => {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
};

interface NormalizedError {
  statusCode: number;
  message: string;
  errors: ApiErrorDetail[];
}

function normalizeError(error: unknown): NormalizedError {
  if (error instanceof ApiError) {
    return {
      statusCode: error.statusCode,
      message: error.message,
      errors: error.errors,
    };
  }

  if (error instanceof ZodError) {
    return {
      statusCode: 422,
      message: 'Validation failed',
      errors: error.issues.map((issue) => ({
        field: issue.path.length ? issue.path.join('.') : undefined,
        message: issue.message,
      })),
    };
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return {
      statusCode: 422,
      message: 'Validation failed',
      errors: Object.values(error.errors).map((entry) => ({
        field: entry.path,
        message: entry.message,
      })),
    };
  }

  if (error instanceof mongoose.Error.CastError) {
    return {
      statusCode: 400,
      message: `Invalid value for ${error.path}`,
      errors: [{ field: error.path, message: 'Invalid identifier or value' }],
    };
  }

  if (error instanceof multer.MulterError) {
    const messages: Record<string, string> = {
      LIMIT_FILE_SIZE: `Each image must be smaller than ${env.MAX_FILE_SIZE_MB}MB`,
      LIMIT_FILE_COUNT: `A maximum of ${env.MAX_PRODUCT_IMAGES} images is allowed`,
      LIMIT_UNEXPECTED_FILE: 'Unexpected file field',
    };
    return {
      statusCode: error.code === 'LIMIT_FILE_SIZE' ? 413 : 400,
      message: messages[error.code] ?? 'File upload error',
      errors: [{ field: error.field, message: error.message }],
    };
  }

  if (
    error instanceof jwt.JsonWebTokenError ||
    error instanceof jwt.TokenExpiredError ||
    error instanceof jwt.NotBeforeError
  ) {
    return {
      statusCode: 401,
      message: 'Invalid or expired token',
      errors: [],
    };
  }

  if (
    error &&
    typeof error === 'object' &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  ) {
    const keyValue = (error as { keyValue?: Record<string, unknown> }).keyValue ?? {};
    const fields = Object.keys(keyValue);
    return {
      statusCode: 409,
      message: fields.length
        ? `A record with this ${fields.join(', ')} already exists`
        : 'Duplicate record',
      errors: fields.map((field) => ({ field, message: 'Must be unique' })),
    };
  }

  if (
    error instanceof SyntaxError &&
    'status' in error &&
    (error as { status?: number }).status === 400
  ) {
    return { statusCode: 400, message: 'Invalid JSON body', errors: [] };
  }

  return {
    statusCode: 500,
    message: 'Internal server error',
    errors: [],
  };
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  const normalized = normalizeError(error);

  if (normalized.statusCode >= 500) {
    console.error('[error]', error);
  }

  const message =
    normalized.statusCode >= 500 && env.isProduction
      ? 'Internal server error'
      : normalized.message;

  res.status(normalized.statusCode).json({
    success: false,
    message,
    errors: normalized.errors,
    ...(env.isDevelopment && error instanceof Error ? { stack: error.stack } : {}),
  });
};
