import type { RequestHandler } from 'express';
import { ZodError, type ZodType } from 'zod';
import { ApiError } from '../utils/ApiError';

export type ValidationSource = 'body' | 'query' | 'params';

function toValidationDetails(error: ZodError) {
  return error.issues.map((issue) => ({
    field: issue.path.length ? issue.path.join('.') : undefined,
    message: issue.message,
  }));
}

export function validate(schema: ZodType, source: ValidationSource = 'body'): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      next(ApiError.unprocessable('Validation failed', toValidationDetails(result.error)));
      return;
    }

    if (source === 'query') {
      req.validatedQuery = result.data;
    } else if (source === 'params') {
      req.params = result.data as typeof req.params;
    } else {
      req.body = result.data;
    }

    next();
  };
}
