import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { PendingRegistration, UserProfile } from '@/types';
import { zustandStorage } from './storage';
import { tokenStorage } from './tokenStorage';

type RegisteredAccount = {
  email: string;
  password: string;
  profile: UserProfile;
};

type AuthState = {
  user: UserProfile | null;
  token: string | null;
  hasSeenOnboarding: boolean;
  isDemo: boolean;
  hasHydrated: boolean;
  pendingRegistration: PendingRegistration | null;
  registeredAccount: RegisteredAccount | null;
  signIn: (
    user: UserProfile,
    token: string,
    isDemo?: boolean,
    refreshToken?: string,
  ) => void;
  signOut: () => void;
  completeOnboarding: () => void;
  updateUser: (patch: Partial<UserProfile>) => void;
  startRegistration: (input: PendingRegistration) => void;
  clearPendingRegistration: () => void;
  saveRegisteredAccount: (account: RegisteredAccount) => void;
  bootstrapToken: () => Promise<void>;
  setHasHydrated: (value: boolean) => void;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      hasSeenOnboarding: false,
      isDemo: false,
      hasHydrated: false,
      pendingRegistration: null,
      registeredAccount: null,
      signIn: (user, token, isDemo = false, refreshToken) => {
        void tokenStorage.set(token);
        if (refreshToken) void tokenStorage.setRefresh(refreshToken);
        set({
          user,
          token,
          isDemo,
          hasSeenOnboarding: true,
          pendingRegistration: null,
        });
      },
      signOut: () => {
        void tokenStorage.clear();
        set({ user: null, token: null, isDemo: false, pendingRegistration: null });
      },
      completeOnboarding: () => set({ hasSeenOnboarding: true }),
      updateUser: (patch) => {
        const user = get().user;
        if (!user) return;
        set({ user: { ...user, ...patch } });
      },
      startRegistration: (input) => set({ pendingRegistration: input }),
      clearPendingRegistration: () => set({ pendingRegistration: null }),
      saveRegisteredAccount: (account) => set({ registeredAccount: account }),
      bootstrapToken: async () => {
        const [token] = await Promise.all([
          tokenStorage.get(),
          tokenStorage.getRefresh(),
        ]);
        if (token && get().user) set({ token });
      },
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: 'resell-auth-v1',
      storage: zustandStorage,
      partialize: (state) => ({
        user: state.user,
        hasSeenOnboarding: state.hasSeenOnboarding,
        isDemo: state.isDemo,
        registeredAccount: state.registeredAccount,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
