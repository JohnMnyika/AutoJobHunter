import { prisma } from '../config/db.js';
import { issueTenantToken, loginUser, registerUser } from '../services/authService.js';

function sanitizeUser(user) {
  const { passwordHash, ...rest } = user;
  return rest;
}

export async function register(req, res, next) {
  try {
    const { user, organization, token } = await registerUser(req.body);
    return res.status(201).json({ user: sanitizeUser(user), organization, token });
  } catch (e) {
    return next(e);
  }
}

export async function login(req, res, next) {
  try {
    const { user, token, organizations } = await loginUser(req.body);
    return res.json({ user: sanitizeUser(user), organizations, token });
  } catch (e) {
    return next(e);
  }
}

export async function me(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        organizationUsers: { include: { organization: true, role: true } }
      }
    });
    if (!user) return res.status(404).json({ error: 'User not found' });

    return res.json({
      user: sanitizeUser(user),
      organizations: user.organizationUsers.map((ou) => ({
        id: ou.organization.id,
        name: ou.organization.name,
        role: ou.role.key
      }))
    });
  } catch (e) {
    return next(e);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const user = await prisma.user.update({
      where: { id: req.userId },
      data: req.body
    });
    return res.json({ user: sanitizeUser(user) });
  } catch (e) {
    return next(e);
  }
}

export async function switchTenant(req, res, next) {
  try {
    const { organizationId } = req.body;
    if (!organizationId) return res.status(400).json({ error: 'organizationId is required' });

    const token = await issueTenantToken(req.userId, organizationId);
    return res.json({ token, organizationId });
  } catch (e) {
    return next(e);
  }
}
