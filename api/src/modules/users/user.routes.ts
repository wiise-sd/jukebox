import { Router } from 'express';
import { loginRateLimit, registerRateLimit } from '../../shared/middlewares/rateLimit.js';
import { userLoginRequestSchema, userRegisterRequestSchema } from './user.schema.js';
import { loginUser, registerUser } from './user.service.js';

export const userRoutes = Router();

userRoutes.post('/register', registerRateLimit, async (req, res) => {
  res.status(201).json(await registerUser(userRegisterRequestSchema.parse(req.body)));
});

userRoutes.post('/login', loginRateLimit, async (req, res) => {
  res.json(await loginUser(userLoginRequestSchema.parse(req.body)));
});
