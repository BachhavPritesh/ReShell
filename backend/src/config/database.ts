import mongoose from 'mongoose';
import { env } from './env';

let listenersRegistered = false;

function registerConnectionListeners(): void {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    if (!env.isTest) console.log(`[db] connected to ${mongoose.connection.name}`);
  });
  mongoose.connection.on('error', (error) => {
    console.error('[db] connection error:', error.message);
  });
  mongoose.connection.on('disconnected', () => {
    if (!env.isTest) console.warn('[db] disconnected');
  });
}

export async function connectDatabase(uri: string = env.MONGODB_URI): Promise<void> {
  registerConnectionListeners();
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    autoIndex: !env.isProduction,
    serverSelectionTimeoutMS: 10_000,
  });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

export function getDatabaseStatus(): 'disconnected' | 'connected' | 'connecting' | 'disconnecting' {
  const states: Record<number, 'disconnected' | 'connected' | 'connecting' | 'disconnecting'> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] ?? 'disconnected';
}
