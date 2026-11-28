import { defineConfig } from 'vitest/config';

const testMongoUri =
  process.env.TEST_MONGODB_URI ?? 'mongodb://127.0.0.1:27017/resell_test';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    fileParallelism: false,
    sequence: { concurrent: false },
    setupFiles: ['./tests/setup.ts'],
    testTimeout: 30_000,
    hookTimeout: 30_000,
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: testMongoUri,
      TEST_MONGODB_URI: testMongoUri,
      JWT_ACCESS_SECRET: 'test-access-secret-0123456789-abcdefghij',
      JWT_REFRESH_SECRET: 'test-refresh-secret-0123456789-abcdefghij',
      UPLOAD_DIR: 'uploads-test',
      RATE_LIMIT_MAX: '10000',
      CLIENT_URL: 'http://localhost:8081',
    },
  },
});
