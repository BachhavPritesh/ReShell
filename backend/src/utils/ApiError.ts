export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly errors: ApiErrorDetail[];
  public readonly code?: string;
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    message: string,
    errors: ApiErrorDetail[] = [],
    code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = 'Bad request', errors: ApiErrorDetail[] = []): ApiError {
    return new ApiError(400, message, errors, 'BAD_REQUEST');
  }

  static unauthorized(message = 'Authentication required'): ApiError {
    return new ApiError(401, message, [], 'UNAUTHORIZED');
  }

  static forbidden(message = 'You do not have permission to perform this action'): ApiError {
    return new ApiError(403, message, [], 'FORBIDDEN');
  }

  static notFound(message = 'Resource not found'): ApiError {
    return new ApiError(404, message, [], 'NOT_FOUND');
  }

  static conflict(message = 'Resource already exists', errors: ApiErrorDetail[] = []): ApiError {
    return new ApiError(409, message, errors, 'CONFLICT');
  }

  static unprocessable(message = 'Validation failed', errors: ApiErrorDetail[] = []): ApiError {
    return new ApiError(422, message, errors, 'VALIDATION_ERROR');
  }

  static tooManyRequests(message = 'Too many requests'): ApiError {
    return new ApiError(429, message, [], 'RATE_LIMITED');
  }

  static internal(message = 'Internal server error'): ApiError {
    return new ApiError(500, message, [], 'INTERNAL_ERROR');
  }
}
