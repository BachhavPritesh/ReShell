import { Product } from '../products/product.model';
import { RefreshToken } from '../auth/refresh-token.model';
import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, getPagination } from '../../utils/pagination';
import { deleteAsset, uploadImage } from '../../utils/storage';
import { User, type UserDocument } from './user.model';

interface UpdateProfileInput {
  name?: string;
  bio?: string;
  phone?: string;
  location?: { city?: string; state?: string };
}

function publicProfile(user: UserDocument, activeListingCount: number) {
  return {
    id: user._id.toString(),
    name: user.name,
    bio: user.bio ?? '',
    avatar: user.avatar ?? null,
    location: user.location ?? {},
    rating: user.rating,
    reviewCount: user.reviewCount,
    isEmailVerified: user.isEmailVerified,
    memberSince: user.createdAt,
    activeListingCount,
  };
}

export async function getMe(user: UserDocument) {
  return user.toJSON();
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const update: Record<string, unknown> = {};
  if (input.name !== undefined) update.name = input.name;
  if (input.bio !== undefined) update.bio = input.bio;
  if (input.phone !== undefined) update.phone = input.phone;
  if (input.location !== undefined) update.location = input.location;

  const user = await User.findByIdAndUpdate(userId, { $set: update }, { returnDocument: 'after', runValidators: true });
  if (!user) throw ApiError.notFound('User not found');
  return user.toJSON();
}

export async function updateAvatar(userId: string, file: Express.Multer.File) {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  const asset = await uploadImage(file.buffer, file.mimetype, 'avatars');
  const previousAvatar = user.avatar;

  try {
    user.avatar = asset;
    await user.save();
  } catch (error) {
    await deleteAsset(asset.publicId);
    throw error;
  }

  await deleteAsset(previousAvatar?.publicId);
  return user.toJSON();
}

export async function getPublicProfile(userId: string) {
  const user = await User.findOne({ _id: userId, isActive: true });
  if (!user) throw ApiError.notFound('User not found');

  const activeListingCount = await Product.countDocuments({
    seller: user._id,
    status: 'active',
  });

  return publicProfile(user, activeListingCount);
}

export async function getSellerListings(
  sellerId: string,
  query: { page?: unknown; limit?: unknown },
) {
  const seller = await User.findOne({ _id: sellerId, isActive: true }).select('_id');
  if (!seller) throw ApiError.notFound('Seller not found');

  const { page, limit, skip } = getPagination(query, 20, 100);
  const filter = { seller: seller._id, status: 'active' as const };

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('category', 'name slug icon')
      .populate('seller', 'name avatar rating reviewCount isEmailVerified location createdAt'),
    Product.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function deactivateAccount(userId: string): Promise<void> {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');

  user.isActive = false;
  await user.save();

  await Promise.all([
    RefreshToken.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    ),
    Product.updateMany(
      { seller: user._id, status: 'active' },
      { $set: { status: 'hidden' } },
    ),
  ]);
}
