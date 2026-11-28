import { connectDatabase, disconnectDatabase } from '../config/database';
import { env } from '../config/env';
import { Category } from '../modules/categories/category.model';
import { User } from '../modules/users/user.model';
import { slugify } from '../utils/slugify';

const DEFAULT_CATEGORIES = [
  { name: 'Electronics', icon: 'laptop', sortOrder: 1 },
  { name: 'Mobiles', icon: 'smartphone', sortOrder: 2 },
  { name: 'Computers', icon: 'monitor', sortOrder: 3 },
  { name: 'Fashion', icon: 'shirt', sortOrder: 4 },
  { name: 'Home & Furniture', icon: 'sofa', sortOrder: 5 },
  { name: 'Vehicles', icon: 'car', sortOrder: 6 },
  { name: 'Books', icon: 'book-open', sortOrder: 7 },
  { name: 'Sports', icon: 'dumbbell', sortOrder: 8 },
  { name: 'Accessories', icon: 'watch', sortOrder: 9 },
  { name: 'Other', icon: 'package', sortOrder: 10 },
];

async function seed(): Promise<void> {
  await connectDatabase();

  for (const category of DEFAULT_CATEGORIES) {
    await Category.findOneAndUpdate(
      { slug: slugify(category.name) },
      {
        $setOnInsert: {
          name: category.name,
          slug: slugify(category.name),
          icon: category.icon,
          sortOrder: category.sortOrder,
          isActive: true,
        },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  console.log(`[seed] ${DEFAULT_CATEGORIES.length} categories ensured`);

  const adminEmail = env.ADMIN_EMAIL.trim().toLowerCase();
  let admin = await User.findOne({ email: adminEmail });

  if (!admin) {
    admin = await User.create({
      name: env.ADMIN_NAME,
      email: adminEmail,
      password: env.ADMIN_PASSWORD,
      role: 'admin',
      isEmailVerified: true,
    });
    console.log(`[seed] admin created: ${adminEmail}`);
  } else if (admin.role !== 'admin') {
    admin.role = 'admin';
    await admin.save();
    console.log(`[seed] existing user promoted to admin: ${adminEmail}`);
  } else {
    console.log(`[seed] admin already exists: ${adminEmail}`);
  }

  if (env.isProduction && env.ADMIN_PASSWORD === 'Admin@12345') {
    console.warn('[seed] WARNING: change ADMIN_PASSWORD in production.');
  }

  await disconnectDatabase();
  console.log('[seed] done');
}

seed().catch(async (error) => {
  console.error('[seed] failed:', error);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
