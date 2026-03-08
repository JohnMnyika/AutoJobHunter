import { Router } from 'express';
import { authRequired, adminRequired } from '../middleware/auth.js';
import { listUsers, scrapeMonitor, systemStats } from '../controllers/adminController.js';

const router = Router();

router.use(authRequired, adminRequired);
router.get('/users', listUsers);
router.get('/stats', systemStats);
router.get('/scrapers', scrapeMonitor);

export default router;
