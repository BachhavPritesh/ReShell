import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { CreateListingInput, Product, UpdateListingInput } from '@/types';
import { apiRequest, isLocalFileUri } from './apiClient';
import { apiCondition, mapApiProduct, type ApiProduct } from './mappers';
import { productService } from './productService';

type UploadedImage = { url: string; publicId: string };

function fileNameFor(uri: string, index: number): string {
  const clean = uri.split('?')[0] ?? '';
  const candidate = clean.split('/').pop();
  if (candidate && /\.[a-z0-9]+$/i.test(candidate)) return candidate;
  return `listing-photo-${index + 1}.jpg`;
}

async function uploadLocalImages(uris: string[]): Promise<UploadedImage[]> {
  if (uris.length === 0) return [];

  const formData = new FormData();
  for (const [index, uri] of uris.entries()) {
    if (Platform.OS === 'web') {
      const response = await fetch(uri);
      const blob = await response.blob();
      formData.append('images', blob, fileNameFor(uri, index));
    } else {
      // Expo's fetch only supports Blob/File parts; RN's { uri } shape throws
      // "Unsupported FormDataPart implementation".
      formData.append('images', new File(uri));
    }
  }

  const payload = await apiRequest<{ images: UploadedImage[] }>('/products/images', {
    method: 'POST',
    formData,
  });
  return payload.images;
}

async function prepareImages(images: string[]): Promise<UploadedImage[]> {
  const local = images.filter(isLocalFileUri);
  const remote = images.filter((uri) => !isLocalFileUri(uri));

  const uploaded = await uploadLocalImages(local);
  return [
    ...remote.map((url) => ({ url, publicId: '' })),
    ...uploaded,
  ];
}

function buildCreateBody(input: CreateListingInput, categoryId: string, images: UploadedImage[]) {
  return {
    title: input.title,
    description: input.description,
    price: input.price,
    originalPrice: input.originalPrice ?? null,
    category: categoryId,
    brand: input.brand,
    condition: apiCondition(input.condition),
    images,
    location: input.location,
    specs: input.specs,
  };
}

export const listingService = {
  async create(input: CreateListingInput): Promise<Product> {
    const [categoryId, images] = await Promise.all([
      productService.categoryId(input.category),
      prepareImages(input.images),
    ]);

    const payload = await apiRequest<{ product: ApiProduct }>('/products', {
      method: 'POST',
      body: buildCreateBody(input, categoryId, images),
    });
    return mapApiProduct(payload.product);
  },

  async update(id: string, patch: UpdateListingInput): Promise<Product> {
    const body: Record<string, unknown> = {};

    if (patch.title !== undefined) body.title = patch.title;
    if (patch.description !== undefined) body.description = patch.description;
    if (patch.price !== undefined) body.price = patch.price;
    if (patch.originalPrice !== undefined) body.originalPrice = patch.originalPrice;
    if (patch.brand !== undefined) body.brand = patch.brand;
    if (patch.location !== undefined) body.location = patch.location;
    if (patch.specs !== undefined) body.specs = patch.specs;
    if (patch.condition !== undefined) body.condition = apiCondition(patch.condition);
    if (patch.category !== undefined) {
      body.category = await productService.categoryId(patch.category);
    }
    if (patch.images !== undefined) {
      body.images = await prepareImages(patch.images);
    }

    const payload = await apiRequest<{ product: ApiProduct }>(`/products/${id}`, {
      method: 'PATCH',
      body,
    });
    return mapApiProduct(payload.product);
  },

  async remove(id: string): Promise<void> {
    await apiRequest<{ deleted: boolean }>(`/products/${id}`, { method: 'DELETE' });
  },

  async markSold(id: string): Promise<Product> {
    const payload = await apiRequest<{ product: ApiProduct }>(`/products/${id}/sold`, {
      method: 'PATCH',
    });
    return mapApiProduct(payload.product);
  },

  async relist(id: string): Promise<Product> {
    const payload = await apiRequest<{ product: ApiProduct }>(`/products/${id}/unhide`, {
      method: 'PATCH',
    });
    return mapApiProduct(payload.product);
  },

  async deactivate(id: string): Promise<Product> {
    const payload = await apiRequest<{ product: ApiProduct }>(`/products/${id}/hide`, {
      method: 'PATCH',
    });
    return mapApiProduct(payload.product);
  },
};
