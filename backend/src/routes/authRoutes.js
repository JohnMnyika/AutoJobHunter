import { Router } from 'express';
import { login, me, register, switchTenant, updateProfile } from '../controllers/authController.js';
import { authRequired } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, profileUpdateSchema, registerSchema, switchTenantSchema } from '../types/schemas.js';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/me', authRequired, me);
router.patch('/me', authRequired, validate(profileUpdateSchema), updateProfile);
router.post('/switch-tenant', authRequired, validate(switchTenantSchema), switchTenant);

export default router;
