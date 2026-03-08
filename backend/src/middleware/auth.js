import { verifyJwt } from '../utils/jwt.js';
import { prisma } from '../config/db.js';

export function authRequired(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing auth token' });
  }

  try {
    const token = auth.slice(7);
    req.user = verifyJwt(token);
    req.userId = req.user.sub;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

export async function tenantRequired(req, res, next) {
  const tenantId = req.user?.tenantId || req.headers['x-tenant-id'];
  if (!tenantId || typeof tenantId !== 'string') {
    return res.status(400).json({ error: 'Tenant context missing' });
  }

  const membership = await prisma.organizationUser.findUnique({
    where: {
      organizationId_userId: {
        organizationId: tenantId,
        userId: req.userId
      }
    },
    include: { role: true }
  });

  if (!membership) {
    return res.status(403).json({ error: 'User is not a member of this organization' });
  }

  req.tenantId = tenantId;
  req.userRole = membership.role.key;
  return next();
}

export function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.userRole)) {
      return res.status(403).json({ error: 'Insufficient role permissions' });
    }
    return next();
  };
}

export function platformAdminRequired(req, res, next) {
  prisma.user
    .findUnique({ where: { id: req.userId }, select: { isPlatformAdmin: true } })
    .then((u) => {
      if (!u?.isPlatformAdmin) return res.status(403).json({ error: 'Platform admin access required' });
      return next();
    })
    .catch(next);
}
