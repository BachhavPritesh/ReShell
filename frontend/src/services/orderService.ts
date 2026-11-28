import type { Order, OrderStatus, ShippingAddress } from '@/types';
import { apiRequest, fetchAllPages } from './apiClient';
import { mapApiOrder, type ApiOrder } from './mappers';

export type CreateOrderInput = {
  productId: string;
  shippingAddress: ShippingAddress;
  note?: string;
};

export const orderService = {
  async list(params?: { role?: 'buyer' | 'seller'; status?: OrderStatus }): Promise<Order[]> {
    const query = new URLSearchParams();
    if (params?.role) query.set('role', params.role);
    if (params?.status) query.set('status', params.status);
    const qs = query.toString();
    const path = qs ? `/orders?${qs}` : '/orders';
    const items = await fetchAllPages<ApiOrder>(path, 'items');
    return items.map(mapApiOrder);
  },

  async create(input: CreateOrderInput): Promise<Order> {
    const payload = await apiRequest<{ order: ApiOrder }>('/orders', {
      method: 'POST',
      body: input,
    });
    return mapApiOrder(payload.order);
  },

  async accept(orderId: string): Promise<Order> {
    const payload = await apiRequest<{ order: ApiOrder }>(`/orders/${orderId}/accept`, {
      method: 'PATCH',
    });
    return mapApiOrder(payload.order);
  },

  async reject(orderId: string, reason?: string): Promise<Order> {
    const payload = await apiRequest<{ order: ApiOrder }>(`/orders/${orderId}/reject`, {
      method: 'PATCH',
      body: { reason: reason ?? '' },
    });
    return mapApiOrder(payload.order);
  },

  async cancel(orderId: string): Promise<Order> {
    const payload = await apiRequest<{ order: ApiOrder }>(`/orders/${orderId}/cancel`, {
      method: 'PATCH',
    });
    return mapApiOrder(payload.order);
  },
};
