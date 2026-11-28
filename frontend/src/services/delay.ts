import { MOCK_DELAY } from '@/constants/config';

export function simulateLatency(): Promise<void> {
  const ms =
    MOCK_DELAY.min +
    Math.floor(Math.random() * (MOCK_DELAY.max - MOCK_DELAY.min));
  return new Promise((resolve) => setTimeout(resolve, ms));
}
