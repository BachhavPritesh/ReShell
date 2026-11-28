import { create } from 'zustand';

export type ToastPayload = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export type Toast = ToastPayload & { id: number };

type ToastState = {
  toast: Toast | null;
  show: (payload: ToastPayload) => void;
  hide: () => void;
};

export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  show: (payload) => set({ toast: { ...payload, id: Date.now() } }),
  hide: () => set({ toast: null }),
}));
