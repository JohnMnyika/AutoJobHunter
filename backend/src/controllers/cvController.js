import { parseCvFile, saveCv } from '../services/cvService.js';
import { prisma } from '../config/db.js';

export async function uploadCv(req, res, next) {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const rawText = await parseCvFile(req.file);
    const cv = await saveCv(req.user.sub, req.file, rawText);
    return res.status(201).json({ cv });
  } catch (e) {
    return next(e);
  }
}

export async function listCvs(req, res, next) {
  try {
    const cvs = await prisma.cv.findMany({ where: { userId: req.user.sub }, orderBy: { createdAt: 'desc' } });
    return res.json({ cvs });
  } catch (e) {
    return next(e);
  }
}
