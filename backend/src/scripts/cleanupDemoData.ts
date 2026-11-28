import { connectDatabase, disconnectDatabase } from '../config/database';
import { RefreshToken } from '../modules/auth/refresh-token.model';
import { Notification } from '../modules/notifications/notification.model';
import { Order } from '../modules/orders/order.model';
import { Product } from '../modules/products/product.model';
import { Report } from '../modules/reports/report.model';
import { User } from '../modules/users/user.model';
import { WishlistItem } from '../modules/wishlist/wishlist.model';

export const DEMO_EMAILS = [
  'demo@resell.app',
  'aarav@resell.app',
  'priya@resell.app',
  'rohan@resell.app',
  'kabir@resell.app',
  'meera@resell.app',
  'sana@resell.app',
] as const;

export interface CleanupSummary {
  applied: boolean;
  users: number;
  products: number;
  orders: number;
  notifications: number;
  wishlistItems: number;
  reports: number;
  refreshTokens: number;
}

export async function cleanupDemoData(options: { apply?: boolean } = {}): Promise<CleanupSummary> {
  const apply = Boolean(options.apply);
  const demoUsers = await User.find({ email: { $in: [...DEMO_EMAILS] } }).select('_id');
  const demoUserIds = demoUsers.map((user) => user._id);

  if (demoUserIds.length === 0) {
    return {
      applied: apply,
      users: 0,
      products: 0,
      orders: 0,
      notifications: 0,
      wishlistItems: 0,
      reports: 0,
      refreshTokens: 0,
    };
  }

  const demoProducts = await Product.find({ seller: { $in: demoUserIds } }).select('_id');
  const demoProductIds = demoProducts.map((product) => product._id);

  const orderFilter = {
    $or: [
      { buyer: { $in: demoUserIds } },
      { seller: { $in: demoUserIds } },
      ...(demoProductIds.length > 0 ? [{ product: { $in: demoProductIds } }] : []),
    ],
  };

  const notificationFilter = {
    $or: [
      { recipient: { $in: demoUserIds } },
      ...(demoProductIds.length > 0 ? [{ 'data.productId': { $in: demoProductIds } }] : []),
    ],
  };

  const wishlistFilter = {
    $or: [
      { user: { $in: demoUserIds } },
      ...(demoProductIds.length > 0 ? [{ product: { $in: demoProductIds } }] : []),
    ],
  };

  const reportFilter = {
    $or: [
      { reporter: { $in: demoUserIds } },
      ...(demoProductIds.length > 0 ? [{ product: { $in: demoProductIds } }] : []),
    ],
  };

  const refreshTokenFilter = { user: { $in: demoUserIds } };

  const [orders, notifications, wishlistItems, reports, refreshTokens] = await Promise.all([
    Order.countDocuments(orderFilter),
    Notification.countDocuments(notificationFilter),
    WishlistItem.countDocuments(wishlistFilter),
    Report.countDocuments(reportFilter),
    RefreshToken.countDocuments(refreshTokenFilter),
  ]);

  if (apply) {
    await Promise.all([
      Order.deleteMany(orderFilter),
      Notification.deleteMany(notificationFilter),
      WishlistItem.deleteMany(wishlistFilter),
      Report.deleteMany(reportFilter),
      RefreshToken.deleteMany(refreshTokenFilter),
    ]);
    await Product.deleteMany({ _id: { $in: demoProductIds } });
    await User.deleteMany({ _id: { $in: demoUserIds } });
  }

  return {
    applied: apply,
    users: demoUserIds.length,
    products: demoProductIds.length,
    orders,
    notifications,
    wishlistItems,
    reports,
    refreshTokens,
  };
}

async function runCli(): Promise<void> {
  const apply = process.argv.includes('--apply');
  await connectDatabase();
  try {
    const summary = await cleanupDemoData({ apply });
    console.log(
      `[cleanup:demo] ${apply ? 'APPLIED' : 'DRY-RUN'}:`,
      JSON.stringify(summary),
    );
  } finally {
    await disconnectDatabase();
  }
}

const isCli =
  process.argv[1]?.endsWith('cleanupDemoData.ts') ||
  process.argv[1]?.endsWith('cleanupDemoData.js');

if (isCli) {
  runCli().catch(async (error) => {
    console.error('[cleanup:demo] failed:', error);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });
}
