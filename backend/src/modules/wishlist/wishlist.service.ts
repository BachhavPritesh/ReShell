import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, getPagination } from '../../utils/pagination';
import { Product } from '../products/product.model';
import { WishlistItem } from './wishlist.model';

const PRODUCT_POPULATE = [
  { path: 'category', select: 'name slug icon' },
  {
    path: 'seller',
    select: 'name avatar rating reviewCount isEmailVerified location createdAt',
  },
];

async function assertProductExists(productId: string) {
  const product = await Product.findOne({
    _id: productId,
    status: { $ne: 'deleted' },
  }).select('_id');
  if (!product) throw ApiError.notFound('Listing not found');
  return product;
}

async function populatedWishlistItem(userId: string, productId: string) {
  return WishlistItem.findOne({ user: userId, product: productId }).populate({
    path: 'product',
    populate: PRODUCT_POPULATE,
  });
}

export async function addToWishlist(userId: string, productId: string) {
  await assertProductExists(productId);

  try {
    await WishlistItem.updateOne(
      { user: userId, product: productId },
      { $setOnInsert: { user: userId, product: productId } },
      { upsert: true },
    );
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
  }

  const item = await populatedWishlistItem(userId, productId);
  if (!item) throw ApiError.internal('Could not save wishlist item');
  return { id: item._id.toString(), product: item.product, createdAt: item.createdAt };
}

export async function removeFromWishlist(userId: string, productId: string) {
  const result = await WishlistItem.deleteOne({ user: userId, product: productId });
  return { removed: result.deletedCount > 0 };
}

export async function getWishlist(
  userId: string,
  query: { page?: unknown; limit?: unknown },
) {
  const { page, limit, skip } = getPagination(query, 20, 100);

  const [items, total] = await Promise.all([
    WishlistItem.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: 'product', populate: PRODUCT_POPULATE }),
    WishlistItem.countDocuments({ user: userId }),
  ]);

  return {
    items: items
      .filter((item) => item.product)
      .map((item) => ({
        id: item._id.toString(),
        product: item.product,
        createdAt: item.createdAt,
      })),
    meta: buildPaginationMeta(total, page, limit),
  };
}

export async function isWishlisted(userId: string, productId: string) {
  const item = await WishlistItem.findOne({ user: userId, product: productId }).select('_id');
  return { wishlisted: Boolean(item) };
}
