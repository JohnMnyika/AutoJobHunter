import { Router } from 'express';
import { getSubscription, stripeWebhook, upgradePlan } from '../controllers/billingController.js';
import { authRequired, requireRole, tenantRequired } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { subscriptionUpgradeSchema } from '../types/schemas.js';

const router = Router();

router.post('/webhook', stripeWebhook);
router.get('/', authRequired, tenantRequired, getSubscription);
router.post('/upgrade', authRequired, tenantRequired, requireRole(['owner', 'admin']), validate(subscriptionUpgradeSchema), upgradePlan);

export default router;
