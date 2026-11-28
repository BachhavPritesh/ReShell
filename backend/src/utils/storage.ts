import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary';
import { env } from '../config/env';
import { ApiError } from './ApiError';

export interface StoredAsset {
  url: string;
  publicId: string;
}

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const LOCAL_PREFIX = 'local:';
const UPLOAD_URL_PREFIX = '/uploads/';

function hasValidImageSignature(buffer: Buffer, mimetype: string): boolean {
  if (mimetype === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    return buffer.length >= 8 && buffer.subarray(0, 8).equals(signature);
  }
  if (mimetype === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }
  return false;
}

function uploadsRoot(): string {
  return path.resolve(process.cwd(), env.UPLOAD_DIR);
}

function assertSafeLocalPath(relativePath: string): string {
  const root = uploadsRoot();
  const absolute = path.resolve(root, relativePath);
  if (absolute !== root && !absolute.startsWith(`${root}${path.sep}`)) {
    throw ApiError.badRequest('Invalid upload path');
  }
  return absolute;
}

export async function uploadImage(
  buffer: Buffer,
  mimetype: string,
  folder = 'products',
): Promise<StoredAsset> {
  const extension = MIME_EXTENSIONS[mimetype];
  if (!extension) throw ApiError.unprocessable('Unsupported image type');
  if (!hasValidImageSignature(buffer, mimetype)) {
    throw ApiError.unprocessable('The uploaded file is not a valid image');
  }

  if (isCloudinaryConfigured) {
    return new Promise<StoredAsset>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `${env.CLOUDINARY_FOLDER}/${folder}`,
          resource_type: 'image',
        },
        (error, result) => {
          if (error || !result) {
            reject(ApiError.internal('Image upload failed'));
            return;
          }
          resolve({ url: result.secure_url, publicId: result.public_id });
        },
      );
      stream.end(buffer);
    });
  }

  const safeFolder = folder.replace(/[^a-z0-9_-]/gi, '');
  const filename = `${crypto.randomUUID()}${extension}`;
  const relativePath = `${safeFolder}/${filename}`;
  const absolutePath = assertSafeLocalPath(relativePath);

  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, buffer);

  return {
    url: `${UPLOAD_URL_PREFIX}${relativePath}`,
    publicId: `${LOCAL_PREFIX}${relativePath}`,
  };
}

export async function deleteAsset(publicId?: string | null): Promise<void> {
  if (!publicId) return;

  if (publicId.startsWith(LOCAL_PREFIX)) {
    const relativePath = publicId.slice(LOCAL_PREFIX.length);
    try {
      const absolutePath = assertSafeLocalPath(relativePath);
      await fs.unlink(absolutePath);
    } catch {
      // Missing files are already effectively deleted.
    }
    return;
  }

  if (isCloudinaryConfigured) {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      console.error('[storage] Cloudinary delete failed:', (error as Error).message);
    }
  }
}

export async function deleteAssets(
  assets: Array<{ publicId?: string | null }>,
): Promise<void> {
  await Promise.all(assets.map((asset) => deleteAsset(asset.publicId)));
}

const DEMO_IMAGE_HOSTS = [
  'https://images.unsplash.com/',
  'https://picsum.photos/',
];

export function isAllowedImageUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;

  if (!env.isProduction && DEMO_IMAGE_HOSTS.some((host) => url.startsWith(host))) {
    return true;
  }

  if (isCloudinaryConfigured) {
    return url.startsWith(`https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/`);
  }

  return url.startsWith(UPLOAD_URL_PREFIX) || url.startsWith(`${env.SERVER_URL.replace(/\/$/, '')}${UPLOAD_URL_PREFIX}`);
}

export function derivePublicId(url: string): string {
  if (url.startsWith(UPLOAD_URL_PREFIX)) {
    return `${LOCAL_PREFIX}${url.slice(UPLOAD_URL_PREFIX.length)}`;
  }

  const serverUrl = env.SERVER_URL.replace(/\/$/, '');
  if (url.startsWith(`${serverUrl}${UPLOAD_URL_PREFIX}`)) {
    return `${LOCAL_PREFIX}${url.slice(`${serverUrl}${UPLOAD_URL_PREFIX}`.length)}`;
  }

  if (isCloudinaryConfigured) {
    const match = /\/upload\/(?:v\d+\/)?(.+)$/.exec(url);
    if (match?.[1]) {
      return match[1].replace(/\.[^./]+$/, '');
    }
  }

  return '';
}

export function normalizeImageInput(
  input: string | { url?: string; publicId?: string },
): StoredAsset {
  const url = typeof input === 'string' ? input : input.url;
  if (!url || !isAllowedImageUrl(url)) {
    throw ApiError.unprocessable(
      'Images must be uploaded through the ReSell upload endpoint',
      [{ field: 'images', message: 'Invalid or untrusted image URL' }],
    );
  }

  const normalizedUrl = url.startsWith(env.SERVER_URL.replace(/\/$/, ''))
    ? url.slice(env.SERVER_URL.replace(/\/$/, '').length)
    : url;

  const providedPublicId = typeof input === 'string' ? '' : input.publicId ?? '';
  return {
    url: normalizedUrl,
    publicId: providedPublicId || derivePublicId(url),
  };
}
