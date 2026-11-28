import { Platform, Share } from 'react-native';

import type { Product } from '@/types';
import { formatINR } from '@/utils/format';

export type ShareResult = 'shared' | 'copied' | 'dismissed' | 'failed';

function productUrl(productId: string): string {
  const path = `/product/${encodeURIComponent(productId)}`;
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.origin}${path}`;
  }
  return `https://resell.app${path}`;
}

export async function shareProduct(product: Product): Promise<ShareResult> {
  const url = productUrl(product.id);
  const title = `${product.title} · ${formatINR(product.price)}`;
  const message = `${title}\n${url}`;

  if (Platform.OS === 'web') {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function'
    ) {
      try {
        await navigator.share({ title, text: product.title, url });
        return 'shared';
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          return 'dismissed';
        }
      }
    }

    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard?.writeText
    ) {
      try {
        await navigator.clipboard.writeText(url);
        return 'copied';
      } catch {
        return 'failed';
      }
    }

    return 'failed';
  }

  const result = await Share.share({ message, title, url });
  return result.action === Share.dismissedAction ? 'dismissed' : 'shared';
}
