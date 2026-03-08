import { Router } from 'express';
import { login, me, register, updateProfile } from '../controllers/authController.js';
import { authRequired } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, profileUpdateSchema, registerSchema } from '../types/schemas.js';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/me', authRequired, me);
router.patch('/me', authRequired, validate(profileUpdateSchema), updateProfile);

export default router;
