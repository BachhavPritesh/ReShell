import { DEMO_CREDENTIALS, OTP_CODE } from '@/constants/config';
import { tokenStorage } from '@/store/tokenStorage';
import type { UserProfile } from '@/types';
import { apiRequest, mapApiUserToProfile } from './apiClient';

export type AuthResult = {
  user: UserProfile;
  token: string;
  refreshToken: string;
};

type ApiTokens = {
  accessToken: string;
  refreshToken: string;
};

type ApiAuthPayload = {
  user: Parameters<typeof mapApiUserToProfile>[0];
  tokens: ApiTokens;
};

async function persistTokens(tokens: ApiTokens): Promise<void> {
  await Promise.all([
    tokenStorage.set(tokens.accessToken),
    tokenStorage.setRefresh(tokens.refreshToken),
  ]);
}

function toAuthResult(payload: ApiAuthPayload): AuthResult {
  return {
    user: mapApiUserToProfile(payload.user),
    token: payload.tokens.accessToken,
    refreshToken: payload.tokens.refreshToken,
  };
}

export const authService = {
  async signIn(email: string, password: string): Promise<AuthResult> {
    const payload = await apiRequest<ApiAuthPayload>('/auth/login', {
      method: 'POST',
      body: { email: email.trim().toLowerCase(), password },
      auth: false,
    });
    await persistTokens(payload.tokens);
    return toAuthResult(payload);
  },

  async demoSignIn(): Promise<AuthResult> {
    return this.signIn(DEMO_CREDENTIALS.email, DEMO_CREDENTIALS.password);
  },

  async signUp(
    name: string,
    email: string,
    password: string,
    _city = 'Mumbai',
    phone = '+91 90000 00000',
  ): Promise<AuthResult> {
    const payload = await apiRequest<ApiAuthPayload>('/auth/register', {
      method: 'POST',
      body: {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone.trim(),
      },
      auth: false,
    });
    await persistTokens(payload.tokens);
    return toAuthResult(payload);
  },

  async me(): Promise<UserProfile> {
    const payload = await apiRequest<{ user: Parameters<typeof mapApiUserToProfile>[0] }>(
      '/auth/me',
    );
    return mapApiUserToProfile(payload.user);
  },

  async refreshSession(): Promise<AuthResult | null> {
    const refreshToken = await tokenStorage.getRefresh();
    if (!refreshToken) return null;

    try {
      const payload = await apiRequest<ApiAuthPayload>('/auth/refresh', {
        method: 'POST',
        body: { refreshToken },
        auth: false,
      });
      await persistTokens(payload.tokens);
      return toAuthResult(payload);
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    const refreshToken = await tokenStorage.getRefresh();
    if (refreshToken) {
      await apiRequest<{ revoked: boolean }>('/auth/logout', {
        method: 'POST',
        body: { refreshToken },
        auth: false,
      }).catch(() => undefined);
    }
    await tokenStorage.clear();
  },

  async sendOtp(phone: string): Promise<void> {
    if (phone.replace(/\D/g, '').length < 10) {
      throw new Error('Enter a valid 10-digit phone number.');
    }
  },

  async verifyOtp(code: string): Promise<void> {
    if (code !== OTP_CODE) {
      throw new Error(`That code is incorrect. Use ${OTP_CODE} for this demo.`);
    }
  },

  async resetPassword(email: string): Promise<void> {
    await apiRequest<{ sent: boolean }>('/auth/forgot-password', {
      method: 'POST',
      body: { email: email.trim().toLowerCase() },
      auth: false,
    });
  },
};
