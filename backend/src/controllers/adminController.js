import { prisma } from '../config/db.js';
import { getQueueMetrics } from '../queues/queues.js';

export async function listUsers(req, res, next) {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        fullName: true,
        isPlatformAdmin: true,
        createdAt: true,
        organizationUsers: {
          include: {
            organization: { select: { id: true, name: true } },
            role: { select: { key: true } }
          }
        }
      }
    });
    return res.json({ users });
  } catch (e) {
    return next(e);
  }
}

export async function systemStats(req, res, next) {
  try {
    const [users, organizations, jobs, matches, applications, subscriptions, plans, pendingNotifications, queueMetrics] = await Promise.all([
      prisma.user.count(),
      prisma.organization.count(),
      prisma.job.count(),
      prisma.jobMatch.count(),
      prisma.application.count(),
      prisma.subscription.count(),
      prisma.plan.count(),
      prisma.notification.count({ where: { sent: false } }),
      getQueueMetrics()
    ]);

    return res.json({
      stats: { users, organizations, jobs, matches, applications, subscriptions, plans, pendingNotifications },
      queues: queueMetrics
    });
  } catch (e) {
    return next(e);
  }
}

export async function scrapeMonitor(req, res, next) {
  try {
    const latestJobs = await prisma.job.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        organization: { select: { id: true, name: true } }
      }
    });

    const usage = await prisma.usageLimit.findMany({
      orderBy: { weekStart: 'desc' },
      take: 100,
      include: {
        organization: { select: { id: true, name: true } }
      }
    });

    const subscriptions = await prisma.subscription.findMany({
      include: { organization: { select: { id: true, name: true } }, plan: true },
      orderBy: { updatedAt: 'desc' },
      take: 100
    });

    return res.json({ latestJobs, usage, subscriptions });
  } catch (e) {
    return next(e);
  }
}
