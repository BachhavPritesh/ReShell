import { isValidObjectId } from 'mongoose';
import { ApiError } from '../../utils/ApiError';
import { slugify } from '../../utils/slugify';
import { Product } from '../products/product.model';
import { Category, type CategoryDocument } from './category.model';

export const DEFAULT_CATEGORIES = [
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
] as const;

export async function ensureDefaultCategories(): Promise<number> {
  for (const category of DEFAULT_CATEGORIES) {
    const slug = slugify(category.name);
    await Category.findOneAndUpdate(
      { slug },
      {
        $setOnInsert: {
          name: category.name,
          slug,
          icon: category.icon,
          sortOrder: category.sortOrder,
          isActive: true,
        },
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  return DEFAULT_CATEGORIES.length;
}

interface CategoryInput {
  name?: string;
  description?: string;
  icon?: string;
  isActive?: boolean;
  sortOrder?: number;
}

async function findByIdentifier(identifier: string): Promise<CategoryDocument> {
  const query = isValidObjectId(identifier)
    ? { $or: [{ _id: identifier }, { slug: identifier.toLowerCase() }] }
    : { slug: identifier.toLowerCase() };

  const category = await Category.findOne(query);
  if (!category) throw ApiError.notFound('Category not found');
  return category;
}

export async function listCategories() {
  return Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
}

export async function getCategory(identifier: string) {
  const category = await findByIdentifier(identifier);
  if (!category.isActive) throw ApiError.notFound('Category not found');
  return category;
}

export async function createCategory(input: CategoryInput) {
  const name = input.name!.trim();
  const slug = slugify(name);

  const existing = await Category.findOne({ $or: [{ name }, { slug }] }).select('_id');
  if (existing) throw ApiError.conflict('A category with this name already exists');

  return Category.create({
    name,
    slug,
    description: input.description ?? '',
    icon: input.icon ?? '',
    isActive: input.isActive ?? true,
    sortOrder: input.sortOrder ?? 0,
  });
}

export async function updateCategory(identifier: string, input: CategoryInput) {
  const category = await findByIdentifier(identifier);

  if (input.name !== undefined && input.name !== category.name) {
    const slug = slugify(input.name);
    const duplicate = await Category.findOne({
      _id: { $ne: category._id },
      $or: [{ name: input.name }, { slug }],
    }).select('_id');
    if (duplicate) throw ApiError.conflict('A category with this name already exists');

    category.name = input.name;
    category.slug = slug;
  }

  if (input.description !== undefined) category.description = input.description;
  if (input.icon !== undefined) category.icon = input.icon;
  if (input.isActive !== undefined) category.isActive = input.isActive;
  if (input.sortOrder !== undefined) category.sortOrder = input.sortOrder;

  await category.save();
  return category;
}

export async function deleteCategory(identifier: string) {
  const category = await findByIdentifier(identifier);

  const productCount = await Product.countDocuments({ category: category._id });
  if (productCount > 0) {
    throw ApiError.conflict(
      'This category is used by existing listings and cannot be deleted. Deactivate it instead.',
    );
  }

  await category.deleteOne();
  return { deleted: true };
}
