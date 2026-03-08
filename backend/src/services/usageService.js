import { prisma } from '../config/db.js';

function weekStartUtc() {
  const now = new Date();
  const day = (now.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - day));
}

export async function getOrgUsageSnapshot(organizationId) {
  const weekStart = weekStartUtc();
  const usage = await prisma.usageLimit.upsert({
    where: { organizationId_weekStart: { organizationId, weekStart } },
    update: {},
    create: { organizationId, weekStart }
  });

  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    include: { plan: true }
  });

  if (!subscription) throw new Error('Subscription not found');

  return { usage, plan: subscription.plan, subscription };
}

export async function consumeUsage(organizationId, metric, increment = 1) {
  const weekStart = weekStartUtc();
  const data = {};
  if (metric === 'jobMatchesCount') data.jobMatchesCount = { increment };
  if (metric === 'autoApplyCount') data.autoApplyCount = { increment };
  if (metric === 'aiRequestsCount') data.aiRequestsCount = { increment };

  return prisma.usageLimit.upsert({
    where: { organizationId_weekStart: { organizationId, weekStart } },
    create: {
      organizationId,
      weekStart,
      jobMatchesCount: metric === 'jobMatchesCount' ? increment : 0,
      autoApplyCount: metric === 'autoApplyCount' ? increment : 0,
      aiRequestsCount: metric === 'aiRequestsCount' ? increment : 0
    },
    update: data
  });
}

export async function enforceFeatureGate(organizationId, feature) {
  const { usage, plan } = await getOrgUsageSnapshot(organizationId);

  if (feature === 'AUTO_APPLY' && !plan.autoApplyEnabled) {
    throw new Error('Auto apply is only available on Pro plan');
  }

  if (feature === 'JOB_MATCH' && plan.jobMatchesPerWeek !== null && usage.jobMatchesCount >= plan.jobMatchesPerWeek) {
    throw new Error('Weekly job match limit reached for current plan');
  }

  if (feature === 'AI_REQUEST' && plan.aiRequestsPerWeek !== null && usage.aiRequestsCount >= plan.aiRequestsPerWeek) {
    throw new Error('Weekly AI request limit reached for current plan');
  }

  return { usage, plan };
}
