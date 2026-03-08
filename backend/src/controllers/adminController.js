import { prisma } from '../config/db.js';

export async function listUsers(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        createdAt: true,
        _count: { select: { applications: true, matches: true, cvs: true } }
      }
    });
    return res.json({ users });
  } catch (e) {
    return next(e);
  }
}

export async function systemStats(req, res, next) {
  try {
    const [users, jobs, matches, applications, pendingNotifications] = await Promise.all([
      prisma.user.count(),
      prisma.job.count(),
      prisma.jobMatch.count(),
      prisma.application.count(),
      prisma.notification.count({ where: { sent: false } })
    ]);

    return res.json({
      stats: { users, jobs, matches, applications, pendingNotifications }
    });
  } catch (e) {
    return next(e);
  }
}

export async function scrapeMonitor(req, res, next) {
  try {
    const latestJobs = await prisma.job.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50
    });
    return res.json({ latestJobs });
  } catch (e) {
    return next(e);
  }
}
