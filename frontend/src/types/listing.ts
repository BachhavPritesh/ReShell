import type { CategoryId, Condition, ProductLocation, ProductSpec } from './product';

export type DraftImage = {
  uri: string;
  fileName?: string;
  mimeType?: string;
};

export type CreateListingInput = {
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: CategoryId;
  brand: string;
  condition: Condition;
  images: string[];
  location: ProductLocation;
  specs: ProductSpec[];
};

export type UpdateListingInput = Partial<CreateListingInput>;

export type ListingDraft = CreateListingInput & {
  coverIndex: number;
};
