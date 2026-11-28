import { queryKeys } from '@/hooks/queryKeys';
import { queryClient } from '@/providers/queryClient';
import { useAuthStore } from '@/store/authStore';
import { useFavoritesStore } from '@/store/favoritesStore';
import { apiRequest } from './apiClient';
import type { ApiProduct } from './mappers';

function invalidateWishlist(): void {
  void queryClient.invalidateQueries({ queryKey: queryKeys.wishlist });
}

function signedIn(): boolean {
  return Boolean(useAuthStore.getState().user);
}

export const favoritesService = {
  async listIds(): Promise<string[]> {
    const payload = await apiRequest<{ items: { product: ApiProduct }[] }>(
      '/wishlist?limit=100',
    );
    return payload.items
      .map((item) => item.product?.id)
      .filter((id): id is string => Boolean(id));
  },

  async sync(): Promise<void> {
    if (!signedIn()) return;
    const ids = await this.listIds();
    useFavoritesStore.setState({ ids });
  },

  async add(productId: string): Promise<void> {
    if (!signedIn()) return;
    await apiRequest(`/wishlist/${productId}`, { method: 'POST' });
    invalidateWishlist();
  },

  async remove(productId: string): Promise<void> {
    if (!signedIn()) return;
    await apiRequest(`/wishlist/${productId}`, { method: 'DELETE' });
    invalidateWishlist();
  },

  toggle(productId: string): void {
    const store = useFavoritesStore.getState();
    const wasFavorite = store.ids.includes(productId);
    store.toggle(productId);

    const action = wasFavorite ? this.remove(productId) : this.add(productId);
    void action.catch(() => {
      useFavoritesStore.getState().toggle(productId);
    });
  },

  removeWithSync(productId: string): void {
    useFavoritesStore.getState().remove(productId);
    void this.remove(productId).catch(() => undefined);
  },

  clearLocal(): void {
    useFavoritesStore.getState().clear();
  },
};
