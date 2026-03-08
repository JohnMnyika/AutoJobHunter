import { prisma } from '../config/db.js';
import { issueTenantToken } from '../services/authService.js';

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .slice(0, 40);
}

async function ensureUniqueOrgSlug(base) {
  let slug = base || 'organization';
  let attempt = 0;
  while (attempt < 20) {
    const probe = attempt ? `${slug}-${attempt}` : slug;
    const existing = await prisma.organization.findUnique({ where: { slug: probe } });
    if (!existing) return probe;
    attempt += 1;
  }
  return `${slug}-${Date.now()}`;
}

export async function createOrganization(req, res, next) {
  try {
    const ownerRole = await prisma.role.upsert({
      where: { key: 'owner' },
      update: {},
      create: { key: 'owner', name: 'Owner', description: 'Organization owner' }
    });
    const freePlan = await prisma.plan.upsert({
      where: { code: 'FREE' },
      update: {},
      create: {
        code: 'FREE',
        name: 'Free',
        priceMonthlyUsd: 0,
        jobMatchesPerWeek: 20,
        aiRequestsPerWeek: 10,
        autoApplyEnabled: false
      }
    });

    const slug = await ensureUniqueOrgSlug(slugify(req.body.name));
    const org = await prisma.organization.create({
      data: {
        name: req.body.name,
        slug,
        users: {
          create: {
            userId: req.userId,
            roleId: ownerRole.id
          }
        },
        subscriptions: {
          create: { planId: freePlan.id, status: 'ACTIVE' }
        }
      }
    });

    const token = await issueTenantToken(req.userId, org.id);
    return res.status(201).json({ organization: org, token });
  } catch (e) {
    return next(e);
  }
}

export async function inviteOrganizationUser(req, res, next) {
  try {
    const existingUser = await prisma.user.findUnique({ where: { email: req.body.email } });
    if (!existingUser) {
      return res.status(404).json({ error: 'User does not exist. Ask user to register first.' });
    }

    const role = await prisma.role.findUnique({ where: { key: req.body.role } });
    if (!role) return res.status(400).json({ error: 'Invalid role' });

    const orgUser = await prisma.organizationUser.upsert({
      where: {
        organizationId_userId: {
          organizationId: req.tenantId,
          userId: existingUser.id
        }
      },
      update: { roleId: role.id },
      create: {
        organizationId: req.tenantId,
        userId: existingUser.id,
        roleId: role.id
      },
      include: {
        user: { select: { id: true, email: true, fullName: true } },
        role: true
      }
    });

    return res.status(201).json({ organizationUser: orgUser });
  } catch (e) {
    return next(e);
  }
}

export async function listOrganizationUsers(req, res, next) {
  try {
    const users = await prisma.organizationUser.findMany({
      where: { organizationId: req.tenantId },
      include: {
        user: { select: { id: true, email: true, fullName: true, createdAt: true } },
        role: true
      },
      orderBy: { createdAt: 'asc' }
    });

    return res.json({ users });
  } catch (e) {
    return next(e);
  }
}
