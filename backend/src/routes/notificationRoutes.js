import { Router } from 'express';
import { authRequired, tenantRequired } from '../middleware/auth.js';
import { myNotifications } from '../controllers/notificationController.js';

const router = Router();

router.get('/', authRequired, tenantRequired, myNotifications);

export default router;
