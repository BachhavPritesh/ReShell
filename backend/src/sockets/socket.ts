import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import { env } from '../config/env';
import { User } from '../modules/users/user.model';
import { verifyAccessToken } from '../utils/token';
import { setSocketServer } from './emitter';

function extractToken(socket: Socket): string | null {
  const authToken = socket.handshake.auth?.token;
  if (typeof authToken === 'string' && authToken.length > 0) return authToken;

  const header = socket.handshake.headers.authorization;
  if (typeof header === 'string' && header.toLowerCase().startsWith('bearer ')) {
    return header.slice(7);
  }
  return null;
}

export function initSocket(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins === '*' ? true : env.corsOrigins,
      methods: ['GET', 'POST'],
    },
  });

  setSocketServer(io);

  io.use(async (socket, next) => {
    try {
      const token = extractToken(socket);
      if (!token) return next(new Error('Unauthorized'));

      const payload = verifyAccessToken(token);
      const user = await User.findOne({
        _id: payload.sub,
        isActive: true,
        isSuspended: false,
      }).select('_id');

      if (!user) return next(new Error('Unauthorized'));

      socket.data.userId = String(user._id);
      return next();
    } catch {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId as string;
    socket.join(`user:${userId}`);
    void User.updateOne({ _id: userId }, { $set: { lastSeenAt: new Date() } }).catch(() => {});

    socket.on('disconnect', () => {
      void User.updateOne({ _id: userId }, { $set: { lastSeenAt: new Date() } }).catch(() => {});
    });
  });

  return io;
}
