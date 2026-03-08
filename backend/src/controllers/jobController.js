import { prisma } from '../config/db.js';
import { runScrapingCycle } from '../services/scrapeService.js';
import { matchJobsForUser } from '../services/matchingService.js';

export async function listMatchedJobs(req, res, next) {
  try {
    const matches = await prisma.jobMatch.findMany({
      where: { userId: req.user.sub },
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
      where: { userId: req.user.sub },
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
    const result = await runScrapingCycle();
    return res.json({ result });
  } catch (e) {
    return next(e);
  }
}

export async function triggerMatch(req, res, next) {
  try {
    const result = await matchJobsForUser(req.user.sub);
    return res.json({ result });
  } catch (e) {
    return next(e);
  }
}

export async function updateApplication(req, res, next) {
  try {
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
