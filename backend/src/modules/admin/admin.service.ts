import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, getPagination } from '../../utils/pagination';
import { createNotification } from '../notifications/notification.service';
import { Order } from '../orders/order.model';
import {
  Product,
  type ProductDocument,
} from '../products/product.model';
import { deleteProductAssets } from '../products/product.service';
import { Report, type ReportStatus } from '../reports/report.model';
import { User } from '../users/user.model';
import { WishlistItem } from '../wishlist/wishlist.model';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listReports(query: {
  status?: ReportStatus;
  targetType?: 'product' | 'user';
  page?: unknown;
  limit?: unknown;
}) {
  const { page, limit, skip } = getPagination(query, 20, 100);
  const filter: Record<string, unknown> = {};
  if (query.status) filter.status = query.status;
  if (query.targetType) filter.targetType = query.targetType;

  const [items, total] = await Promise.all([
    Report.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('reporter', 'name email avatar')
      .populate('handledBy', 'name email'),
    Report.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function updateReport(
  adminId: string,
  reportId: string,
  input: { status: ReportStatus; resolutionNote?: string },
) {
  const report = await Report.findById(reportId);
  if (!report) throw ApiError.notFound('Report not found');

  report.status = input.status;
  report.handledBy = adminId as unknown as typeof report.handledBy;
  if (input.resolutionNote !== undefined) report.resolutionNote = input.resolutionNote;
  await report.save();

  await createNotification({
    recipient: report.reporter,
    type: 'moderation',
    title: 'Report update',
    body: `Your report has been ${input.status}.`,
    data: { reportId: report._id },
  });

  return Report.findById(report._id)
    .populate('reporter', 'name email avatar')
    .populate('handledBy', 'name email');
}

async function notifySeller(product: ProductDocument, title: string, body: string) {
  await createNotification({
    recipient: product.seller,
    type: 'moderation',
    title,
    body,
    data: { productId: product._id },
  });
}

export async function moderateProduct(
  adminId: string,
  productId: string,
  input: { action: 'hide' | 'restore' | 'delete' | 'feature' | 'unfeature'; reason?: string },
) {
  const product = await Product.findById(productId);
  if (!product) throw ApiError.notFound('Listing not found');

  switch (input.action) {
    case 'hide': {
      if (product.status === 'deleted') throw ApiError.notFound('Listing not found');
      product.status = 'hidden';
      await product.save();
      await notifySeller(
        product,
        'Listing hidden by moderation',
        input.reason
          ? `Your listing "${product.title}" was hidden: ${input.reason}`
          : `Your listing "${product.title}" was hidden by a moderator.`,
      );
      break;
    }
    case 'restore': {
      if (product.status === 'deleted') {
        throw ApiError.conflict('Deleted listings cannot be restored');
      }
      product.status = product.soldAt ? 'sold' : 'active';
      await product.save();
      await notifySeller(
        product,
        'Listing restored',
        `Your listing "${product.title}" is visible again.`,
      );
      break;
    }
    case 'delete': {
      if (product.status === 'deleted') throw ApiError.notFound('Listing not found');
      product.status = 'deleted';
      await product.save();
      await Promise.all([
        deleteProductAssets(product),
        WishlistItem.deleteMany({ product: product._id }),
      ]);
      await notifySeller(
        product,
        'Listing removed by moderation',
        input.reason
          ? `Your listing "${product.title}" was removed: ${input.reason}`
          : `Your listing "${product.title}" was removed by a moderator.`,
      );
      break;
    }
    case 'feature': {
      product.isFeatured = true;
      await product.save();
      break;
    }
    case 'unfeature': {
      product.isFeatured = false;
      await product.save();
      break;
    }
    default:
      throw ApiError.badRequest('Unsupported moderation action');
  }

  return Product.findById(product._id)
    .populate('category', 'name slug icon')
    .populate('seller', 'name email avatar');
}

export async function setUserSuspension(
  adminId: string,
  userId: string,
  input: { suspend?: boolean; reason?: string },
) {
  if (userId === adminId) {
    throw ApiError.unprocessable('You cannot suspend your own account');
  }

  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');
  if (user.role === 'admin') {
    throw ApiError.forbidden('Admin accounts cannot be suspended through this endpoint');
  }

  const suspend = input.suspend ?? true;
  user.isSuspended = suspend;
  user.suspendedReason = suspend
    ? input.reason ?? 'Violation of community guidelines'
    : null;
  await user.save();

  if (suspend) {
    const { RefreshToken } = await import('../auth/refresh-token.model');
    await RefreshToken.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }

  await createNotification({
    recipient: user._id,
    type: 'moderation',
    title: suspend ? 'Account suspended' : 'Account reinstated',
    body: suspend
      ? input.reason ?? 'Your account has been suspended for violating community guidelines.'
      : 'Your account has been reinstated. Welcome back.',
  });

  return user.toJSON();
}

export async function listUsers(query: {
  q?: string;
  status?: 'active' | 'suspended' | 'deactivated';
  page?: unknown;
  limit?: unknown;
}) {
  const { page, limit, skip } = getPagination(query, 20, 100);
  const filter: Record<string, unknown> = {};

  if (query.q) {
    const regex = { $regex: escapeRegex(query.q), $options: 'i' };
    filter.$or = [{ name: regex }, { email: regex }];
  }

  if (query.status === 'suspended') filter.isSuspended = true;
  else if (query.status === 'deactivated') filter.isActive = false;
  else if (query.status === 'active') {
    filter.isActive = true;
    filter.isSuspended = false;
  }

  const [items, total] = await Promise.all([
    User.find(filter)
      .select('name email role avatar location rating reviewCount isActive isSuspended isEmailVerified createdAt lastSeenAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getStats() {
  const [totalUsers, activeUsers, suspendedUsers, totalListings, activeListings, pendingReports, totalOrders] =
    await Promise.all([
      User.countDocuments(),
      User.countDocuments({ isActive: true, isSuspended: false }),
      User.countDocuments({ isSuspended: true }),
      Product.countDocuments({ status: { $ne: 'deleted' } }),
      Product.countDocuments({ status: 'active' }),
      Report.countDocuments({ status: 'pending' }),
      Order.countDocuments(),
    ]);

  return {
    users: { total: totalUsers, active: activeUsers, suspended: suspendedUsers },
    listings: { total: totalListings, active: activeListings },
    reports: { pending: pendingReports },
    orders: { total: totalOrders },
  };
}
