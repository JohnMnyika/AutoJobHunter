import { prisma } from '../config/db.js';
import { runScrapingCycle } from '../services/scrapeService.js';
import { matchJobsForUser } from '../services/matchingService.js';

export async function listMatchedJobs(req, res, next) {
  try {
    const matches = await prisma.jobMatch.findMany({
      where: { organizationId: req.tenantId, userId: req.userId },
      include: { job: true },
      orderBy: { matchScore: 'desc' }
    });
    return res.json({ matches });
  } catch (e) {
    return next(e);
  }
}

export async function listApplications(req, res, next) {
  try {
    const applications = await prisma.application.findMany({
      where: { organizationId: req.tenantId, userId: req.userId },
      include: { job: true },
      orderBy: { createdAt: 'desc' }
    });
    return res.json({ applications });
  } catch (e) {
    return next(e);
  }
}

export async function triggerScrape(req, res, next) {
  try {
    const result = await runScrapingCycle(req.tenantId);
    return res.json({ result });
  } catch (e) {
    return next(e);
  }
}

export async function triggerMatch(req, res, next) {
  try {
    const result = await matchJobsForUser(req.tenantId, req.userId);
    return res.json({ result });
  } catch (e) {
    return next(e);
  }
}

export async function updateApplication(req, res, next) {
  try {
    const existing = await prisma.application.findFirst({
      where: { id: req.params.id, organizationId: req.tenantId, userId: req.userId }
    });
    if (!existing) return res.status(404).json({ error: 'Application not found in tenant' });

    const app = await prisma.application.update({
      where: { id: req.params.id },
      data: {
        status: req.body.status,
        interviewAt: req.body.interviewAt ? new Date(req.body.interviewAt) : undefined,
        rejectionReason: req.body.rejectionReason
      }
    });
    return res.json({ application: app });
  } catch (e) {
    return next(e);
  }
}
