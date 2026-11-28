import { ApiError } from '../../utils/ApiError';
import { buildPaginationMeta, getPagination } from '../../utils/pagination';
import { notifyAdmins } from '../notifications/notification.service';
import { Product } from '../products/product.model';
import { User } from '../users/user.model';
import { Report, type ReportReason } from './report.model';

interface CreateReportInput {
  targetType: 'product' | 'user';
  targetId: string;
  reason: ReportReason;
  description?: string;
}

export async function createReport(userId: string, input: CreateReportInput) {
  if (input.targetType === 'user') {
    if (input.targetId === userId) {
      throw ApiError.unprocessable('You cannot report yourself');
    }
    const target = await User.findOne({ _id: input.targetId, isActive: true }).select('_id');
    if (!target) throw ApiError.notFound('User not found');
  } else {
    const product = await Product.findOne({
      _id: input.targetId,
      status: { $ne: 'deleted' },
    }).select('seller');
    if (!product) throw ApiError.notFound('Listing not found');
    if (String(product.seller) === userId) {
      throw ApiError.unprocessable('You cannot report your own listing');
    }
  }

  const existing = await Report.findOne({
    reporter: userId,
    targetType: input.targetType,
    targetId: input.targetId,
    status: { $in: ['pending', 'reviewed'] },
  }).select('_id');

  if (existing) {
    throw ApiError.conflict('You have already reported this item. It is under review.');
  }

  const report = await Report.create({
    reporter: userId,
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason,
    description: input.description ?? '',
  });

  await notifyAdmins({
    type: 'moderation',
    title: 'New report submitted',
    body: `A ${input.targetType} was reported for ${input.reason.replace(/_/g, ' ')}.`,
    data: { reportId: report._id },
  });

  return report;
}

export async function getMyReports(
  userId: string,
  query: { page?: unknown; limit?: unknown },
) {
  const { page, limit, skip } = getPagination(query, 20, 100);
  const filter = { reporter: userId };

  const [items, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Report.countDocuments(filter),
  ]);

  return { items, meta: buildPaginationMeta(total, page, limit) };
}
