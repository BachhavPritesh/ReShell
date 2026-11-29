import http from 'node:http';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env } from './config/env';
import { ensureDefaultCategories } from './modules/categories/category.service';
import { initSocket } from './sockets/socket';

async function startServer(): Promise<void> {
  await connectDatabase();
  await ensureDefaultCategories();

  const app = createApp();
  const httpServer = http.createServer(app);
  const io = initSocket(httpServer);

  httpServer.listen(env.PORT, () => {
    console.log(`[server] ReSell API listening on http://localhost:${env.PORT}`);
    console.log(`[server] API docs: http://localhost:${env.PORT}/api-docs`);
  });

  let shuttingDown = false;

  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`[server] ${signal} received, shutting down gracefully...`);

    const forceExit = setTimeout(() => {
      console.error('[server] Graceful shutdown timed out');
      process.exit(1);
    }, 10_000);
    forceExit.unref();

    io.close();
    httpServer.close(async () => {
      try {
        await disconnectDatabase();
        console.log('[server] Shutdown complete');
        process.exit(0);
      } catch (error) {
        console.error('[server] Error during shutdown:', error);
        process.exit(1);
      }
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    console.error('[server] Unhandled rejection:', reason);
  });
  process.on('uncaughtException', (error) => {
    console.error('[server] Uncaught exception:', error);
    void shutdown('uncaughtException');
  });
}

startServer().catch((error) => {
  console.error('[server] Failed to start:', error);
  process.exit(1);
});
