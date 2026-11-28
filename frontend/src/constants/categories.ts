import {
  Armchair,
  BookOpen,
  Car,
  Dumbbell,
  Laptop,
  LayoutGrid,
  Shirt,
  Smartphone,
} from 'lucide-react-native';

import type { Category, CategoryId } from '@/types';

export const CATEGORIES: Category[] = [
  { id: 'mobiles', label: 'Mobiles', icon: Smartphone },
  { id: 'electronics', label: 'Electronics', icon: Laptop },
  { id: 'fashion', label: 'Fashion', icon: Shirt },
  { id: 'furniture', label: 'Furniture', icon: Armchair },
  { id: 'vehicles', label: 'Vehicles', icon: Car },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'sports', label: 'Sports', icon: Dumbbell },
  { id: 'more', label: 'More', icon: LayoutGrid },
];

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  mobiles: 'Mobiles',
  electronics: 'Electronics',
  fashion: 'Fashion',
  furniture: 'Furniture',
  vehicles: 'Vehicles',
  books: 'Books',
  sports: 'Sports',
  more: 'More',
};

export function getCategory(id: CategoryId): Category {
  return CATEGORIES.find((category) => category.id === id) ?? CATEGORIES[7];
}
