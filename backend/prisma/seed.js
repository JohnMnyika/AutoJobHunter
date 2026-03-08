import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function upsertRole(key, name, description) {
  return prisma.role.upsert({
    where: { key },
    update: { name, description },
    create: { key, name, description }
  });
}

async function upsertPlan(code, name, priceMonthlyUsd, jobMatchesPerWeek, aiRequestsPerWeek, autoApplyEnabled) {
  return prisma.plan.upsert({
    where: { code },
    update: { name, priceMonthlyUsd, jobMatchesPerWeek, aiRequestsPerWeek, autoApplyEnabled },
    create: { code, name, priceMonthlyUsd, jobMatchesPerWeek, aiRequestsPerWeek, autoApplyEnabled }
  });
}

async function main() {
  const [ownerRole, adminRole, memberRole] = await Promise.all([
    upsertRole('owner', 'Owner', 'Organization owner'),
    upsertRole('admin', 'Admin', 'Organization administrator'),
    upsertRole('member', 'Member', 'Organization member')
  ]);

  const [freePlan] = await Promise.all([
    upsertPlan('FREE', 'Free', 0, 20, 10, false),
    upsertPlan('PRO', 'Pro', 49, null, null, true)
  ]);

  const email = 'admin@autojobhunter.local';
  const existing = await prisma.user.findUnique({ where: { email } });
  const passwordHash = await bcrypt.hash('Admin123!', 12);

  const user = existing
    ? await prisma.user.update({ where: { id: existing.id }, data: { passwordHash, isPlatformAdmin: true } })
    : await prisma.user.create({
        data: {
          email,
          passwordHash,
          fullName: 'AutoJobHunter Admin',
          isPlatformAdmin: true
        }
      });

  const org = await prisma.organization.upsert({
    where: { slug: 'autojobhunter-admin' },
    update: {},
    create: {
      name: 'AutoJobHunter Admin',
      slug: 'autojobhunter-admin'
    }
  });

  await prisma.organizationUser.upsert({
    where: {
      organizationId_userId: {
        organizationId: org.id,
        userId: user.id
      }
    },
    update: { roleId: ownerRole.id },
    create: {
      organizationId: org.id,
      userId: user.id,
      roleId: ownerRole.id
    }
  });

  await prisma.subscription.upsert({
    where: { organizationId: org.id },
    update: { planId: freePlan.id, status: 'ACTIVE' },
    create: {
      organizationId: org.id,
      planId: freePlan.id,
      status: 'ACTIVE'
    }
  });

  const now = new Date();
  const weekStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - ((now.getUTCDay() + 6) % 7)));
  await prisma.usageLimit.upsert({
    where: { organizationId_weekStart: { organizationId: org.id, weekStart } },
    update: {},
    create: { organizationId: org.id, weekStart }
  });

  console.log('Seed complete:', { ownerRole: ownerRole.key, adminRole: adminRole.key, memberRole: memberRole.key });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
