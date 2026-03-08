import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import {
  listApplications,
  listMatchedJobs,
  triggerMatch,
  triggerScrape,
  updateApplication
} from '../controllers/jobController.js';

const router = Router();

router.get('/matches', authRequired, listMatchedJobs);
router.get('/applications', authRequired, listApplications);
router.post('/scrape', authRequired, triggerScrape);
router.post('/match', authRequired, triggerMatch);
router.patch('/applications/:id', authRequired, updateApplication);

export default router;
