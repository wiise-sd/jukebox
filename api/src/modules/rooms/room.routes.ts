import { Router } from 'express';
import { authRateLimit } from '../../shared/middlewares/rateLimit.js';
import { authHostRequestSchema } from './room.schema.js';
import { authenticateHost } from './room.service.js';

export const roomRoutes = Router();

// no Express 5, erros de handlers async chegam sozinhos ao errorHandler
roomRoutes.post('/auth-host', authRateLimit, async (req, res) => {
  const credentials = authHostRequestSchema.parse(req.body);
  res.json(await authenticateHost(credentials));
});
