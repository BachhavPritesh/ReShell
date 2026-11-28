import type { LucideIcon } from 'lucide-react-native';

export type CategoryId =
  | 'mobiles'
  | 'electronics'
  | 'fashion'
  | 'furniture'
  | 'vehicles'
  | 'books'
  | 'sports'
  | 'more';

export type Condition = 'Like New' | 'Excellent' | 'Good' | 'Fair';

export type ListingStatus = 'active' | 'sold' | 'inactive';

export type SortOption = 'recent' | 'price-asc' | 'price-desc' | 'popular';

export type ProductLocation = {
  city: string;
  state: string;
};

export type ProductSpec = {
  label: string;
  value: string;
};

export type Product = {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: CategoryId;
  brand: string;
  condition: Condition;
  images: string[];
  location: ProductLocation;
  postedAt: string;
  views: number;
  sellerId: string;
  status: ListingStatus;
  isFeatured: boolean;
  specs: ProductSpec[];
};

export type ProductFilters = {
  query: string;
  category?: CategoryId;
  minPrice?: number;
  maxPrice?: number;
  conditions: Condition[];
  city?: string;
};

export type Category = {
  id: CategoryId;
  label: string;
  icon: LucideIcon;
};
