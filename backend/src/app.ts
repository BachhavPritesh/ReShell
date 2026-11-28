import path from 'node:path';
import compression from 'compression';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { getDatabaseStatus } from './config/database';
import { env } from './config/env';
import { openapiSpec } from './docs/openapi';
import { errorHandler, notFound } from './middleware/error.middleware';
import { apiLimiter } from './middleware/rate-limit.middleware';
import { sanitizeRequest } from './middleware/sanitize.middleware';
import routes from './routes';

export function createApp(): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: env.corsOrigins === '*' ? true : env.corsOrigins,
      credentials: false,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  if (!env.isTest) {
    app.use(morgan(env.isProduction ? 'combined' : 'dev'));
  }

  app.use(sanitizeRequest);

  app.use(
    '/uploads',
    express.static(path.resolve(process.cwd(), env.UPLOAD_DIR), {
      maxAge: '7d',
      fallthrough: true,
    }),
  );

  app.get('/api/v1/health', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'ReSell API is healthy',
      data: {
        status: 'ok',
        uptime: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
        environment: env.NODE_ENV,
        database: getDatabaseStatus(),
      },
    });
  });

  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'ReSell API',
      data: {
        version: '1.0.0',
        docs: '/api-docs',
        health: '/api/v1/health',
      },
    });
  });

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));
  app.get('/api-docs.json', (_req, res) => {
    res.json(openapiSpec);
  });

  app.use('/api/v1', apiLimiter, routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
