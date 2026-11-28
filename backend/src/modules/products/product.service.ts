import { isValidObjectId, type QueryFilter, type SortOrder } from 'mongoose';
import type { z } from 'zod';
import { env } from '../../config/env';
import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, getPagination } from '../../utils/pagination';
import {
  deleteAsset,
  deleteAssets,
  normalizeImageInput,
  uploadImage,
  type StoredAsset,
} from '../../utils/storage';
import { createNotification } from '../notifications/notification.service';
import { WishlistItem } from '../wishlist/wishlist.model';
import { Category } from '../categories/category.model';
import { Product, type IProduct, type ProductDocument } from './product.model';
import type {
  createProductSchema,
  listProductsQuerySchema,
  myListingsQuerySchema,
  updateProductSchema,
} from './product.validation';

type CreateProductInput = z.infer<typeof createProductSchema>;
type UpdateProductInput = z.infer<typeof updateProductSchema>;
type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
type MyListingsQuery = z.infer<typeof myListingsQuerySchema>;

const SELLER_FIELDS = 'name avatar rating reviewCount isEmailVerified location createdAt';
const CATEGORY_FIELDS = 'name slug icon';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function sellerIdOf(product: ProductDocument): string {
  const seller = product.seller as unknown as { _id?: unknown } | string;
  return String(typeof seller === 'object' && seller?._id ? seller._id : seller);
}

function sortFor(sort: ListProductsQuery['sort'], hasSearch: boolean): Record<string, SortOrder | { $meta: string }> {
  switch (sort) {
    case 'oldest':
      return { createdAt: 1 };
    case 'price_asc':
      return { price: 1, createdAt: -1 };
    case 'price_desc':
      return { price: -1, createdAt: -1 };
    case 'popular':
      return { views: -1, createdAt: -1 };
    case 'relevance':
      return hasSearch ? { score: { $meta: 'textScore' } } : { createdAt: -1 };
    case 'newest':
    default:
      return { createdAt: -1 };
  }
}

async function assertCategoryExists(categoryId: string): Promise<void> {
  const category = await Category.findById(categoryId).select('_id isActive');
  if (!category) throw ApiError.unprocessable('Category does not exist', [{ field: 'category', message: 'Unknown category' }]);
  if (!category.isActive) {
    throw ApiError.unprocessable('Category is not available', [{ field: 'category', message: 'Inactive category' }]);
  }
}

async function populateProduct(productId: string) {
  return Product.findById(productId)
    .populate('category', CATEGORY_FIELDS)
    .populate('seller', SELLER_FIELDS);
}

export async function uploadProductImages(files: Express.Multer.File[]): Promise<StoredAsset[]> {
  if (!files.length) {
    throw ApiError.unprocessable('At least one image is required', [
      { field: 'images', message: 'No files uploaded' },
    ]);
  }
  if (files.length > env.MAX_PRODUCT_IMAGES) {
    throw ApiError.unprocessable(`A maximum of ${env.MAX_PRODUCT_IMAGES} images is allowed`);
  }

  const uploaded: StoredAsset[] = [];
  try {
    for (const file of files) {
      uploaded.push(await uploadImage(file.buffer, file.mimetype, 'products'));
    }
    return uploaded;
  } catch (error) {
    await deleteAssets(uploaded);
    throw error;
  }
}

export async function createProduct(
  userId: string,
  input: CreateProductInput,
  files: Express.Multer.File[],
) {
  await assertCategoryExists(input.category);

  const providedImages = (input.images ?? []).map(normalizeImageInput);
  const totalImages = providedImages.length + files.length;

  if (totalImages === 0) {
    throw ApiError.unprocessable('At least one image is required', [
      { field: 'images', message: 'Upload at least one image' },
    ]);
  }
  if (totalImages > env.MAX_PRODUCT_IMAGES) {
    throw ApiError.unprocessable(`A maximum of ${env.MAX_PRODUCT_IMAGES} images is allowed`);
  }

  const uploaded = files.length ? await uploadProductImages(files) : [];

  try {
    const { images: _rawImages, ...rest } = input;
    const product = await Product.create({
      ...rest,
      seller: userId,
      images: [...providedImages, ...uploaded],
      status: 'active',
    });
    return await populateProduct(product._id.toString());
  } catch (error) {
    await deleteAssets(uploaded);
    throw error;
  }
}

export async function updateProduct(
  userId: string,
  productId: string,
  input: UpdateProductInput,
  files: Express.Multer.File[],
) {
  const product = await Product.findById(productId);
  if (!product || product.status === 'deleted') throw ApiError.notFound('Listing not found');
  if (sellerIdOf(product) !== userId) {
    throw ApiError.forbidden('You can only modify your own listings');
  }

  if (input.category) await assertCategoryExists(input.category);

  const currentImages = product.images.map((image) => ({
    url: image.url,
    publicId: image.publicId,
  }));
  const removals = new Set(input.removeImagePublicIds ?? []);

  const baseImages = input.images
    ? input.images.map(normalizeImageInput)
    : currentImages;

  const keptImages = baseImages.filter((image) => !removals.has(image.publicId));
  if (keptImages.length + files.length > env.MAX_PRODUCT_IMAGES) {
    throw ApiError.unprocessable(`A maximum of ${env.MAX_PRODUCT_IMAGES} images is allowed`);
  }
  if (keptImages.length + files.length === 0) {
    throw ApiError.unprocessable('A listing must have at least one image');
  }

  const uploaded = files.length ? await uploadProductImages(files) : [];
  const finalImages = [...keptImages, ...uploaded];

  const update: Record<string, unknown> = {};
  for (const field of [
    'title',
    'description',
    'price',
    'originalPrice',
    'category',
    'condition',
    'brand',
    'location',
    'specs',
  ] as const) {
    if (input[field] !== undefined) update[field] = input[field];
  }
  update.images = finalImages;

  try {
    const updated = await Product.findByIdAndUpdate(
      productId,
      { $set: update },
      { returnDocument: 'after', runValidators: true },
    )
      .populate('category', CATEGORY_FIELDS)
      .populate('seller', SELLER_FIELDS);

    const retainedPublicIds = new Set(finalImages.map((image) => image.publicId).filter(Boolean));
    const removedAssets = currentImages.filter(
      (image) => image.publicId && !retainedPublicIds.has(image.publicId),
    );
    await deleteAssets(removedAssets);

    return updated;
  } catch (error) {
    await deleteAssets(uploaded);
    throw error;
  }
}

export async function getProductById(
  productId: string,
  viewerId?: string,
  role?: 'user' | 'admin',
) {
  const product = await Product.findById(productId)
    .populate('category', CATEGORY_FIELDS)
    .populate('seller', SELLER_FIELDS);

  if (!product || product.status === 'deleted') throw ApiError.notFound('Listing not found');

  const isOwner = viewerId !== undefined && sellerIdOf(product) === viewerId;
  if (product.status !== 'active' && !isOwner && role !== 'admin') {
    throw ApiError.notFound('Listing not found');
  }

  if (product.status === 'active' && !isOwner) {
    await Product.updateOne({ _id: product._id }, { $inc: { views: 1 } });
    product.views += 1;
  }

  return product;
}

export async function listProducts(query: ListProductsQuery) {
  const { page, limit, skip } = getPagination(query, 20, 100);

  if (
    query.minPrice !== undefined &&
    query.maxPrice !== undefined &&
    query.minPrice > query.maxPrice
  ) {
    throw ApiError.unprocessable('minPrice cannot be greater than maxPrice');
  }

  const filter: QueryFilter<IProduct> = { status: 'active' };

  if (query.q) {
    filter.$text = { $search: query.q };
  }

  if (query.category) {
    const categoryQuery = isValidObjectId(query.category)
      ? { $or: [{ _id: query.category }, { slug: query.category }] }
      : { slug: query.category };
    const category = await Category.findOne(categoryQuery).select('_id');
    if (!category) {
      return { items: [], meta: buildPaginationMeta(0, page, limit) };
    }
    filter.category = category._id;
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {
      ...(query.minPrice !== undefined ? { $gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { $lte: query.maxPrice } : {}),
    };
  }

  if (query.condition?.length) filter.condition = { $in: query.condition };
  if (query.city) {
    filter['location.city'] = { $regex: `^${escapeRegex(query.city)}$`, $options: 'i' };
  }
  if (query.brand) {
    filter.brand = { $regex: escapeRegex(query.brand), $options: 'i' };
  }
  if (query.seller) filter.seller = query.seller;
  if (query.featured !== undefined) filter.isFeatured = query.featured;

  const sort = sortFor(query.sort, Boolean(query.q));

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('category', CATEGORY_FIELDS)
      .populate('seller', SELLER_FIELDS),
    Product.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getMyListings(userId: string, query: MyListingsQuery) {
  const { page, limit, skip } = getPagination(query, 20, 100);
  const filter: QueryFilter<IProduct> = { seller: userId };
  filter.status = query.status ?? { $ne: 'deleted' };

  const sort: Record<string, 1 | -1> =
    query.sort === 'oldest'
      ? { createdAt: 1 }
      : query.sort === 'price_asc'
        ? { price: 1, createdAt: -1 }
        : query.sort === 'price_desc'
          ? { price: -1, createdAt: -1 }
          : query.sort === 'popular'
            ? { views: -1, createdAt: -1 }
            : { createdAt: -1 };

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('category', CATEGORY_FIELDS)
      .populate('seller', SELLER_FIELDS),
    Product.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function markProductSold(userId: string, productId: string) {
  const product = await Product.findById(productId);
  if (!product || product.status === 'deleted') throw ApiError.notFound('Listing not found');
  if (sellerIdOf(product) !== userId) {
    throw ApiError.forbidden('You can only modify your own listings');
  }

  const wasSold = product.status === 'sold';
  product.status = 'sold';
  product.soldAt = product.soldAt ?? new Date();
  await product.save();

  const populated = await populateProduct(productId);

  if (!wasSold) {
    await createNotification({
      recipient: userId,
      type: 'listing',
      title: 'Listing marked as sold',
      body: `"${product.title}" is now marked as sold.`,
      data: { productId: product._id },
    });

    const wishlistItems = await WishlistItem.find({ product: product._id }).select('user');
    const buyers = wishlistItems
      .map((item) => String(item.user))
      .filter((buyerId) => buyerId !== userId);

    await Promise.all(
      [...new Set(buyers)].map((buyerId) =>
        createNotification({
          recipient: buyerId,
          type: 'product',
          title: 'Wishlist item sold',
          body: `"${product.title}" has been sold.`,
          data: { productId: product._id },
        }),
      ),
    );
  }

  return populated;
}

export async function hideProduct(userId: string, productId: string) {
  const product = await Product.findById(productId);
  if (!product || product.status === 'deleted') throw ApiError.notFound('Listing not found');
  if (sellerIdOf(product) !== userId) {
    throw ApiError.forbidden('You can only modify your own listings');
  }
  if (product.status === 'sold') {
    throw ApiError.unprocessable('Sold listings cannot be hidden');
  }

  product.status = 'hidden';
  await product.save();
  return populateProduct(productId);
}

export async function unhideProduct(userId: string, productId: string) {
  const product = await Product.findById(productId);
  if (!product || product.status === 'deleted') throw ApiError.notFound('Listing not found');
  if (sellerIdOf(product) !== userId) {
    throw ApiError.forbidden('You can only modify your own listings');
  }
  if (product.status !== 'hidden') {
    throw ApiError.unprocessable('Only hidden listings can be unhidden');
  }

  product.status = 'active';
  await product.save();
  return populateProduct(productId);
}

export async function deleteProduct(userId: string, productId: string) {
  const product = await Product.findById(productId);
  if (!product || product.status === 'deleted') throw ApiError.notFound('Listing not found');
  if (sellerIdOf(product) !== userId) {
    throw ApiError.forbidden('You can only delete your own listings');
  }

  product.status = 'deleted';
  await product.save();

  await Promise.all([
    deleteAssets(product.images.map((image) => ({ publicId: image.publicId }))),
    WishlistItem.deleteMany({ product: product._id }),
  ]);

  return { deleted: true };
}

export async function deleteProductAssets(product: ProductDocument): Promise<void> {
  await deleteAssets(product.images.map((image) => ({ publicId: image.publicId })));
}

export async function deleteSingleAsset(publicId?: string): Promise<void> {
  await deleteAsset(publicId);
}
