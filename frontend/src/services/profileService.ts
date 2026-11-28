import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { UserProfile } from '@/types';
import { apiRequest, mapApiUserToProfile } from './apiClient';

type ApiUser = Parameters<typeof mapApiUserToProfile>[0];

function fileNameFor(uri: string): string {
  const candidate = uri.split('?')[0]?.split('/').pop();
  if (candidate && /\.[a-z0-9]+$/i.test(candidate)) return candidate;
  return 'avatar.jpg';
}

async function uploadAvatar(uri: string): Promise<ApiUser> {
  const formData = new FormData();
  const name = fileNameFor(uri);

  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    const blob = await response.blob();
    formData.append('avatar', blob, name);
  } else {
    // Expo's fetch only supports Blob/File parts; RN's { uri } shape throws
    // "Unsupported FormDataPart implementation".
    formData.append('avatar', new File(uri));
  }

  const payload = await apiRequest<{ user: ApiUser }>('/users/me/avatar', {
    method: 'POST',
    formData,
  });
  return payload.user;
}

export const profileService = {
  async update(patch: Partial<UserProfile>): Promise<UserProfile> {
    const avatar = patch.avatarUrl?.trim();
    const isLocalAvatar = Boolean(avatar && /^(file|content|ph|blob|data):/.test(avatar));

    let user: ApiUser | null = isLocalAvatar ? await uploadAvatar(avatar as string) : null;

    const body: Record<string, unknown> = {};
    if (patch.name !== undefined) body.name = patch.name;
    if (patch.phone !== undefined) body.phone = patch.phone;
    if (patch.bio !== undefined) body.bio = patch.bio;
    if (patch.city !== undefined || patch.state !== undefined) {
      body.location = { city: patch.city ?? '', state: patch.state ?? '' };
    }

    if (Object.keys(body).length > 0) {
      const payload = await apiRequest<{ user: ApiUser }>('/users/me', {
        method: 'PATCH',
        body,
      });
      user = payload.user;
    }

    if (!user) {
      const payload = await apiRequest<{ user: ApiUser }>('/users/me');
      user = payload.user;
    }

    return mapApiUserToProfile(user);
  },

  async deactivate(): Promise<void> {
    await apiRequest<{ deactivated: boolean }>('/users/me', {
      method: 'DELETE',
    });
  },
};
