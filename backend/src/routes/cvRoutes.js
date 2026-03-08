import { Router } from 'express';
import multer from 'multer';
import { authRequired } from '../middleware/auth.js';
import { listCvs, uploadCv } from '../controllers/cvController.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });

router.post('/upload', authRequired, upload.single('cv'), uploadCv);
router.get('/', authRequired, listCvs);

export default router;
