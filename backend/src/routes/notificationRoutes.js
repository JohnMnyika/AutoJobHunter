import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { myNotifications } from '../controllers/notificationController.js';

const router = Router();

router.get('/', authRequired, myNotifications);

export default router;
