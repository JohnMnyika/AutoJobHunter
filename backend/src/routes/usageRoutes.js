import { Router } from 'express';
import { getUsage } from '../controllers/usageController.js';
import { authRequired, tenantRequired } from '../middleware/auth.js';

const router = Router();

router.get('/', authRequired, tenantRequired, getUsage);

export default router;
