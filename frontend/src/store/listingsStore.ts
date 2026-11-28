import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { SEED_OWN_LISTINGS } from '@/data/seed';
import type { CreateListingInput, Product, UpdateListingInput } from '@/types';
import { createId } from '@/utils/id';
import { zustandStorage } from './storage';

type ListingsState = {
  listings: Product[];
  hasHydrated: boolean;
  createListing: (input: CreateListingInput) => Product;
  updateListing: (id: string, patch: UpdateListingInput) => void;
  deleteListing: (id: string) => void;
  markSold: (id: string) => void;
  relist: (id: string) => void;
  deactivate: (id: string) => void;
  incrementViews: (id: string) => void;
  resetListings: () => void;
  setHasHydrated: (value: boolean) => void;
};

function withStatus(
  listings: Product[],
  id: string,
  status: Product['status'],
): Product[] {
  return listings.map((listing) =>
    listing.id === id ? { ...listing, status } : listing,
  );
}

export const useListingsStore = create<ListingsState>()(
  persist(
    (set, get) => ({
      listings: SEED_OWN_LISTINGS,
      hasHydrated: false,
      createListing: (input) => {
        const product: Product = {
          ...input,
          id: createId('listing'),
          sellerId: 'me',
          status: 'active',
          isFeatured: false,
          postedAt: new Date().toISOString(),
          views: 0,
        };
        set({ listings: [product, ...get().listings] });
        return product;
      },
      updateListing: (id, patch) =>
        set({
          listings: get().listings.map((listing) =>
            listing.id === id ? { ...listing, ...patch } : listing,
          ),
        }),
      deleteListing: (id) =>
        set({
          listings: get().listings.filter((listing) => listing.id !== id),
        }),
      markSold: (id) => set({ listings: withStatus(get().listings, id, 'sold') }),
      relist: (id) => set({ listings: withStatus(get().listings, id, 'active') }),
      deactivate: (id) =>
        set({ listings: withStatus(get().listings, id, 'inactive') }),
      incrementViews: (id) =>
        set({
          listings: get().listings.map((listing) =>
            listing.id === id
              ? { ...listing, views: listing.views + 1 }
              : listing,
          ),
        }),
      resetListings: () => set({ listings: SEED_OWN_LISTINGS }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: 'resell-listings-v1',
      storage: zustandStorage,
      partialize: (state) => ({ listings: state.listings }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
