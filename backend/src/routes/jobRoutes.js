import { Router } from 'express';
import { authRequired, tenantRequired } from '../middleware/auth.js';
import {
  listApplications,
  listMatchedJobs,
  triggerMatch,
  triggerScrape,
  updateApplication
} from '../controllers/jobController.js';

const router = Router();

router.get('/matches', authRequired, tenantRequired, listMatchedJobs);
router.get('/applications', authRequired, tenantRequired, listApplications);
router.post('/scrape', authRequired, tenantRequired, triggerScrape);
router.post('/match', authRequired, tenantRequired, triggerMatch);
router.patch('/applications/:id', authRequired, tenantRequired, updateApplication);

export default router;
