import multer from 'multer';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const fileFilter: multer.Options['fileFilter'] = (_req, file, callback) => {
  if (!ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
    callback(
      ApiError.unprocessable('Only JPEG, PNG, and WebP images are allowed', [
        { field: file.fieldname, message: 'Unsupported image type' },
      ]),
    );
    return;
  }
  callback(null, true);
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxFileSizeBytes,
    files: env.MAX_PRODUCT_IMAGES,
  },
  fileFilter,
});

export const uploadProductImages = upload.array('images', env.MAX_PRODUCT_IMAGES);
export const uploadAvatar = upload.single('avatar');
