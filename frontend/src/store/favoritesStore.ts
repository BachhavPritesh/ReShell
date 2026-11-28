import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { SEED_FAVORITE_IDS } from '@/data/seed';
import { zustandStorage } from './storage';

type FavoritesState = {
  ids: string[];
  hasHydrated: boolean;
  toggle: (productId: string) => void;
  remove: (productId: string) => void;
  clear: () => void;
  resetFavorites: () => void;
  setHasHydrated: (value: boolean) => void;
};

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      ids: SEED_FAVORITE_IDS,
      hasHydrated: false,
      toggle: (productId) => {
        const ids = get().ids;
        set({
          ids: ids.includes(productId)
            ? ids.filter((id) => id !== productId)
            : [productId, ...ids],
        });
      },
      remove: (productId) =>
        set({ ids: get().ids.filter((id) => id !== productId) }),
      clear: () => set({ ids: [] }),
      resetFavorites: () => set({ ids: SEED_FAVORITE_IDS }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: 'resell-favorites-v1',
      storage: zustandStorage,
      partialize: (state) => ({ ids: state.ids }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);

export function useIsFavorite(productId: string): boolean {
  return useFavoritesStore((state) => state.ids.includes(productId));
}
