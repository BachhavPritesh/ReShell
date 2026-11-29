import { connectDatabase, disconnectDatabase } from '../config/database';
import { env } from '../config/env';
import { ensureDefaultCategories } from '../modules/categories/category.service';
import { User } from '../modules/users/user.model';

async function seed(): Promise<void> {
  await connectDatabase();

  const categoryCount = await ensureDefaultCategories();
  console.log(`[seed] ${categoryCount} categories ensured`);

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
