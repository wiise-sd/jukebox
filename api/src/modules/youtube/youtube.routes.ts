import { youtubeSearchQuerySchema } from '@pula-essa/shared';
import { Router } from 'express';
import { searchRateLimit } from '../../shared/middlewares/rateLimit.js';
import { searchWithCache } from './youtube.search.js';

export const youtubeRoutes = Router();

youtubeRoutes.get('/search', searchRateLimit, async (req, res) => {
  const { q } = youtubeSearchQuerySchema.parse(req.query);
  res.json(await searchWithCache(q));
});
