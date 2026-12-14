import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { app } from './app.js';
import { env } from './config/env.js';
import { registerQueueHandlers, type AppServer } from './modules/queue/queue.socket.js';
import { logger } from './shared/logger.js';

const httpServer = createServer(app);
const io: AppServer = new Server(httpServer, { cors: { origin: env.CORS_ORIGIN } });

io.on('connection', (socket) => {
  logger.debug({ socketId: socket.id }, 'cliente conectado');
  registerQueueHandlers(io, socket);
});

httpServer.listen(env.PORT, () => {
  logger.info(`API em http://localhost:${env.PORT}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void io.close(() => process.exit(0));
  });
}
