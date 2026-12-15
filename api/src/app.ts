import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { roomRoutes } from './modules/rooms/room.routes.js';
import { userRoutes } from './modules/users/user.routes.js';
import { youtubeRoutes } from './modules/youtube/youtube.routes.js';
import { errorHandler } from './shared/middlewares/errorHandler.js';
import { apiRateLimit } from './shared/middlewares/rateLimit.js';

export const app = express();

app.set('trust proxy', env.TRUST_PROXY);
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json({ limit: '10kb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use(apiRateLimit);

app.use('/rooms', roomRoutes);
app.use('/users', userRoutes);
app.use('/youtube', youtubeRoutes);

app.use(errorHandler);
