import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

import { SEED_FAVORITE_IDS, SEED_OWN_LISTINGS } from '@/data/seed';
import { useFavoritesStore } from '@/store/favoritesStore';
import { useListingsStore } from '@/store/listingsStore';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

beforeEach(() => {
  useFavoritesStore.setState({ ids: [] });
  useListingsStore.getState().resetListings();
});

describe('useFavoritesStore', () => {
  test('toggles, removes, clears, and resets favorites', () => {
    useFavoritesStore.getState().toggle('p_iphone13');
    expect(useFavoritesStore.getState().ids).toEqual(['p_iphone13']);

    useFavoritesStore.getState().toggle('p_iphone13');
    expect(useFavoritesStore.getState().ids).toEqual([]);

    useFavoritesStore.getState().toggle('p_macbook_air');
    useFavoritesStore.getState().remove('p_macbook_air');
    expect(useFavoritesStore.getState().ids).toEqual([]);

    useFavoritesStore.getState().resetFavorites();
    expect(useFavoritesStore.getState().ids).toEqual(SEED_FAVORITE_IDS);
  });
});

describe('useListingsStore', () => {
  test('creates, updates, changes status, deletes, and resets listings', () => {
    const created = useListingsStore.getState().createListing({
      title: 'Study Lamp',
      description: 'Warm LED desk lamp with metal arm.',
      price: 1200,
      category: 'more',
      brand: 'Philips',
      condition: 'Good',
      images: ['https://example.com/lamp.jpg'],
      location: { city: 'Pune', state: 'Maharashtra' },
      specs: [{ label: 'Material', value: 'Metal' }],
    });

    expect(
      useListingsStore.getState().listings.some((p) => p.id === created.id),
    ).toBe(true);

    useListingsStore.getState().updateListing(created.id, { price: 1000 });
    expect(
      useListingsStore.getState().listings.find((p) => p.id === created.id)
        ?.price,
    ).toBe(1000);

    useListingsStore.getState().markSold(created.id);
    expect(
      useListingsStore.getState().listings.find((p) => p.id === created.id)
        ?.status,
    ).toBe('sold');

    useListingsStore.getState().relist(created.id);
    expect(
      useListingsStore.getState().listings.find((p) => p.id === created.id)
        ?.status,
    ).toBe('active');

    useListingsStore.getState().deleteListing(created.id);
    expect(
      useListingsStore.getState().listings.some((p) => p.id === created.id),
    ).toBe(false);

    useListingsStore.getState().resetListings();
    expect(useListingsStore.getState().listings).toHaveLength(
      SEED_OWN_LISTINGS.length,
    );
  });
});
