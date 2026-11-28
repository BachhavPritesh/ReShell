import type { RequestHandler } from 'express';

/**
 * Multipart form-data fields arrive as strings. Mobile clients send structured
 * fields (location, specs, images) as JSON strings; parse only those fields.
 */
export function parseJsonFields(fields: string[]): RequestHandler {
  const fieldSet = new Set(fields);

  return (req, _res, next) => {
    if (!req.body || typeof req.body !== 'object') {
      next();
      return;
    }

    for (const field of fieldSet) {
      const value = req.body[field];
      if (typeof value !== 'string') continue;

      const trimmed = value.trim();
      const looksLikeJson =
        (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
        (trimmed.startsWith('[') && trimmed.endsWith(']'));

      if (!looksLikeJson) continue;

      try {
        req.body[field] = JSON.parse(trimmed);
      } catch {
        // Leave the raw value so Zod returns a clear validation error.
      }
    }

    next();
  };
}
