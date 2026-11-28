import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { useAuthStore } from '@/store/authStore';
import { tokenStorage } from '@/store/tokenStorage';
import type { UserProfile } from '@/types';
import { pageUrl } from '@/utils/apiUrl';

export type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
};

export type ApiErrorDetail = {
  field?: string;
  message: string;
};

export class ApiRequestError extends Error {
  status: number;
  details: ApiErrorDetail[];

  constructor(message: string, status: number, details: ApiErrorDetail[] = []) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.details = details;
  }
}

function resolveApiBaseUrl(): string {
  const configured =
    process.env.EXPO_PUBLIC_API_URL ??
    (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl;

  if (configured) return configured.replace(/\/$/, '');

  if (Platform.OS === 'android') return 'http://10.0.2.2:5000/api/v1';
  return 'http://localhost:5000/api/v1';
}

export const API_BASE_URL = resolveApiBaseUrl();
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export function absoluteImageUrl(url: string | undefined | null): string | undefined {
  if (!url) return undefined;
  if (/^https?:\/\//.test(url) || url.startsWith('data:') || url.startsWith('file:')) {
    return url;
  }
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  formData?: FormData;
  auth?: boolean;
  signal?: AbortSignal;
};

type RefreshResponse = {
  user: unknown;
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
};

let refreshPromise: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = await tokenStorage.getRefresh();
    if (!refreshToken) return false;

    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!response.ok) return false;

      const payload = (await response.json()) as ApiEnvelope<RefreshResponse>;
      const { accessToken, refreshToken: nextRefreshToken } = payload.data.tokens;
      await Promise.all([
        tokenStorage.set(accessToken),
        tokenStorage.setRefresh(nextRefreshToken),
      ]);

      const currentUser = useAuthStore.getState().user;
      if (currentUser) {
        useAuthStore.setState({ token: accessToken });
      }
      return true;
    } catch {
      return false;
    }
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

async function parseError(response: Response): Promise<ApiRequestError> {
  try {
    const payload = (await response.json()) as {
      message?: string;
      errors?: ApiErrorDetail[];
    };
    return new ApiRequestError(
      payload.message ?? `Request failed (${response.status})`,
      response.status,
      payload.errors ?? [],
    );
  } catch {
    return new ApiRequestError(`Request failed (${response.status})`, response.status);
  }
}

async function sendWithAuth(
  path: string,
  options: RequestOptions,
): Promise<Response> {
  const { method = 'GET', body, formData, auth = true, signal } = options;

  const send = async (token: string | null): Promise<Response> => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;

    // When sending FormData, do NOT set Content-Type — the runtime adds
    // the correct multipart/form-data boundary automatically.
    if (!formData && body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const reqBody = formData
      ? formData
      : body !== undefined
        ? JSON.stringify(body)
        : undefined;

    const init: RequestInit = { method, headers, body: reqBody, signal };

    // React Native ≥ 0.73+ requires this hint for FormData uploads
    if (formData) {
      (init as Record<string, unknown>).reactNative = { textStreaming: true };
    }

    return fetch(`${API_BASE_URL}${path}`, init);
  };

  let token = auth ? useAuthStore.getState().token ?? (await tokenStorage.get()) : null;
  let response = await send(token);

  if (response.status === 401 && auth) {
    const refreshed = await refreshSession();
    if (!refreshed) {
      await tokenStorage.clear();
      useAuthStore.getState().signOut();
      throw new ApiRequestError('Your session has expired. Please sign in again.', 401);
    }
    token = useAuthStore.getState().token ?? (await tokenStorage.get());
    response = await send(token);
  }

  if (!response.ok) {
    throw await parseError(response);
  }

  return response;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await sendWithAuth(path, options);
  if (response.status === 204) return undefined as T;

  const payload = (await response.json()) as ApiEnvelope<T> & { meta?: ApiEnvelope<T>['meta'] };
  return payload.data;
}

export async function apiRequestWithMeta<T>(
  path: string,
  options: RequestOptions = {},
): Promise<{ data: T; meta: ApiEnvelope<T>['meta'] }> {
  const response = await sendWithAuth(path, options);
  const payload = (await response.json()) as ApiEnvelope<T>;
  return { data: payload.data, meta: payload.meta };
}

export async function fetchAllPages<T>(
  path: string,
  key: string,
  pageSize = 100,
): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  let hasNext = true;

  while (hasNext && page <= 10) {
    const { data, meta } = await apiRequestWithMeta<Record<string, T[]>>(
      pageUrl(path, page, pageSize),
    );
    items.push(...(data[key] ?? []));
    hasNext = Boolean(meta?.hasNextPage);
    page += 1;
  }

  return items;
}

export function isLocalFileUri(uri: string): boolean {
  return /^(file|content|ph|assets-library|blob):/.test(uri) || uri.startsWith('data:');
}

export function mapApiUserToProfile(user: {
  id: string;
  name: string;
  email: string;
  phone?: string;
  bio?: string;
  avatar?: { url: string } | null;
  location?: { city?: string; state?: string };
  createdAt: string;
  rating?: number;
  reviewCount?: number;
  isEmailVerified?: boolean;
}): UserProfile {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone ?? '',
    city: user.location?.city ?? '',
    state: user.location?.state ?? '',
    bio: user.bio || undefined,
    avatarUrl: absoluteImageUrl(user.avatar?.url),
    memberSince: user.createdAt,
    rating: user.rating ?? 0,
    reviewCount: user.reviewCount ?? 0,
    verified: user.isEmailVerified ?? false,
  };
}
