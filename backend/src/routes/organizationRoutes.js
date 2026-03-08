import { Router } from 'express';
import { createOrganization, inviteOrganizationUser, listOrganizationUsers } from '../controllers/organizationController.js';
import { authRequired, requireRole, tenantRequired } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { organizationCreateSchema, organizationInviteSchema } from '../types/schemas.js';

const router = Router();

router.post('/create', authRequired, validate(organizationCreateSchema), createOrganization);
router.post('/invite', authRequired, tenantRequired, requireRole(['owner', 'admin']), validate(organizationInviteSchema), inviteOrganizationUser);
router.get('/users', authRequired, tenantRequired, requireRole(['owner', 'admin']), listOrganizationUsers);

export default router;
