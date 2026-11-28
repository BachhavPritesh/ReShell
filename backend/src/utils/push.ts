import { env } from '../config/env';
import { User } from '../modules/users/user.model';

interface PushPayload {
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

/**
 * Expo push notification transport. Token registration lives in the
 * notifications module; this function is intentionally fire-and-forget so a
 * push provider outage can never fail an API request.
 */
export async function sendExpoPushToUser(userId: string, payload: PushPayload): Promise<void> {
  if (env.isTest) return;

  try {
    const user = await User.findById(userId).select('expoPushTokens');
    const tokens = user?.expoPushTokens ?? [];
    if (tokens.length === 0) return;

    const messages = tokens.map((token) => ({
      to: token,
      sound: 'default',
      title: payload.title,
      body: payload.body,
      data: payload.data ?? {},
    }));

    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(env.EXPO_PUSH_ACCESS_TOKEN
          ? { Authorization: `Bearer ${env.EXPO_PUSH_ACCESS_TOKEN}` }
          : {}),
      },
      body: JSON.stringify(messages),
    });

    if (!response.ok) {
      console.error(`[push] Expo push request failed with status ${response.status}`);
    }
  } catch (error) {
    console.error('[push] Failed to send Expo push notification:', (error as Error).message);
  }
}
