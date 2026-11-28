import { useMutation } from '@tanstack/react-query';

import { profileService } from '@/services';
import { useAuthStore } from '@/store/authStore';
import type { UserProfile } from '@/types';

export function useUpdateProfileMutation() {
  const updateUser = useAuthStore((state) => state.updateUser);

  return useMutation({
    mutationFn: (patch: Partial<UserProfile>) => profileService.update(patch),
    onSuccess: (user) => updateUser(user),
  });
}
