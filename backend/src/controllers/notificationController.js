import { prisma } from '../config/db.js';

export async function myNotifications(req, res, next) {
  try {
    const notifications = await prisma.notification.findMany({
      where: { organizationId: req.tenantId, userId: req.userId },
      orderBy: { createdAt: 'desc' },
      take: 100
    });
    return res.json({ notifications });
  } catch (e) {
    return next(e);
  }
}
