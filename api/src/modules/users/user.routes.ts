import { Router } from 'express';
import { loginRateLimit } from '../../shared/middlewares/rateLimit.js';
import { userLoginRequestSchema } from './user.schema.js';
import { loginUser } from './user.service.js';

export const userRoutes = Router();

userRoutes.post('/login', loginRateLimit, async (req, res) => {
  const result = await loginUser(userLoginRequestSchema.parse(req.body));
  res.status(result.created ? 201 : 200).json(result);
});
