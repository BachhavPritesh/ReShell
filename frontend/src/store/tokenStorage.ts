import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'resell.auth.token';
const REFRESH_TOKEN_KEY = 'resell.auth.refresh';

async function read(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function write(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function remove(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const tokenStorage = {
  get: () => read(TOKEN_KEY),
  set: (token: string) => write(TOKEN_KEY, token),
  remove: () => remove(TOKEN_KEY),
  getRefresh: () => read(REFRESH_TOKEN_KEY),
  setRefresh: (token: string) => write(REFRESH_TOKEN_KEY, token),
  removeRefresh: () => remove(REFRESH_TOKEN_KEY),
  async clear(): Promise<void> {
    await Promise.all([remove(TOKEN_KEY), remove(REFRESH_TOKEN_KEY)]);
  },
};
