import bcrypt from 'bcryptjs';
import { prisma } from '../config/db.js';
import { signJwt } from '../utils/jwt.js';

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

async function getRole(key) {
  const defaults = {
    owner: { name: 'Owner', description: 'Organization owner' },
    admin: { name: 'Admin', description: 'Organization administrator' },
    member: { name: 'Member', description: 'Organization member' }
  };
  const def = defaults[key] || { name: key, description: `${key} role` };
  return prisma.role.upsert({
    where: { key },
    update: def,
    create: { key, ...def }
  });
}

async function getPlan(code = 'FREE') {
  if (code === 'FREE') {
    return prisma.plan.upsert({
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
  }

  return prisma.plan.upsert({
    where: { code: 'PRO' },
    update: {},
    create: {
      code: 'PRO',
      name: 'Pro',
      priceMonthlyUsd: 49,
      jobMatchesPerWeek: null,
      aiRequestsPerWeek: null,
      autoApplyEnabled: true
    }
  });
}

function weekStartUtc() {
  const now = new Date();
  const day = (now.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - day));
}

function buildTokenPayload({ user, tenantId, role, isPlatformAdmin }) {
  return {
    sub: user.id,
    email: user.email,
    tenantId,
    role,
    isPlatformAdmin: Boolean(isPlatformAdmin)
  };
}

export async function registerUser(data) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new Error('Email already in use');

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await prisma.user.create({
    data: {
      email: data.email,
      fullName: data.fullName,
      passwordHash,
      location: data.location,
      desiredSalary: data.desiredSalary
    }
  });

  const organizationName = data.organizationName || `${data.fullName}'s Organization`;
  const slug = await ensureUniqueOrgSlug(slugify(organizationName));
  const ownerRole = await getRole('owner');
  const freePlan = await getPlan('FREE');

  const organization = await prisma.organization.create({
    data: {
      name: organizationName,
      slug,
      users: {
        create: {
          userId: user.id,
          roleId: ownerRole.id
        }
      },
      subscriptions: {
        create: {
          planId: freePlan.id,
          status: 'ACTIVE'
        }
      }
    }
  });

  await prisma.usageLimit.upsert({
    where: { organizationId_weekStart: { organizationId: organization.id, weekStart: weekStartUtc() } },
    update: {},
    create: { organizationId: organization.id, weekStart: weekStartUtc() }
  });

  const token = signJwt(buildTokenPayload({ user, tenantId: organization.id, role: 'owner', isPlatformAdmin: user.isPlatformAdmin }));
  return { user, organization, token };
}

export async function loginUser(data) {
  const user = await prisma.user.findUnique({
    where: { email: data.email },
    include: {
      organizationUsers: {
        include: { organization: true, role: true },
        orderBy: { createdAt: 'asc' }
      }
    }
  });

  if (!user) throw new Error('Invalid credentials');
  const ok = await bcrypt.compare(data.password, user.passwordHash);
  if (!ok) throw new Error('Invalid credentials');

  if (!user.organizationUsers.length) throw new Error('No organization membership found for user');
  const primaryMembership = user.organizationUsers[0];

  const token = signJwt(
    buildTokenPayload({
      user,
      tenantId: primaryMembership.organizationId,
      role: primaryMembership.role.key,
      isPlatformAdmin: user.isPlatformAdmin
    })
  );

  return {
    user,
    token,
    organizations: user.organizationUsers.map((ou) => ({
      id: ou.organization.id,
      name: ou.organization.name,
      role: ou.role.key
    }))
  };
}

export async function issueTenantToken(userId, organizationId) {
  const membership = await prisma.organizationUser.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
    include: { role: true, user: true }
  });

  if (!membership) throw new Error('User is not part of requested organization');

  return signJwt(
    buildTokenPayload({
      user: membership.user,
      tenantId: organizationId,
      role: membership.role.key,
      isPlatformAdmin: membership.user.isPlatformAdmin
    })
  );
}
