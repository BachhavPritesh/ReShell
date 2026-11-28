import type { Schema } from 'mongoose';

/**
 * Consistent JSON output for mobile clients: expose `id`, never `_id`/`__v`,
 * and strip fields that must never leave the API (password, token hashes...).
 */
export function applyJsonTransform(schema: Schema, hiddenFields: string[] = []): void {
  const hidden = new Set(hiddenFields);

  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      if (ret._id !== undefined) {
        ret.id = String(ret._id);
        delete ret._id;
      }
      for (const field of hidden) delete ret[field];
      return ret;
    },
  });

  schema.set('toObject', { virtuals: true, versionKey: false });
}
