import Stripe from 'stripe';
import { prisma } from '../config/db.js';
import { env } from '../config/env.js';

const stripe = env.stripeSecretKey ? new Stripe(env.stripeSecretKey) : null;

export async function upgradeSubscription({ organizationId, userId, planCode }) {
  const plan = await prisma.plan.findUnique({ where: { code: planCode } });
  if (!plan) throw new Error('Plan not found');

  const current = await prisma.subscription.findUnique({ where: { organizationId } });
  if (!current) throw new Error('Subscription not found');

  let checkoutUrl = null;

  if (planCode === 'PRO' && stripe && env.stripeProPriceId) {
    const org = await prisma.organization.findUnique({ where: { id: organizationId } });
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      success_url: `${env.appBaseUrl}/billing?success=1`,
      cancel_url: `${env.appBaseUrl}/billing?canceled=1`,
      line_items: [{ price: env.stripeProPriceId, quantity: 1 }],
      metadata: {
        organizationId,
        userId,
        planCode
      },
      customer_email: undefined
    });
    checkoutUrl = session.url;

    await prisma.billingEvent.create({
      data: {
        organizationId,
        subscriptionId: current.id,
        userId,
        eventType: 'checkout_session_created',
        providerEventId: session.id,
        payload: { url: session.url, organization: org?.name || '' }
      }
    });
  } else {
    await prisma.subscription.update({
      where: { organizationId },
      data: {
        planId: plan.id,
        status: 'ACTIVE'
      }
    });

    await prisma.billingEvent.create({
      data: {
        organizationId,
        subscriptionId: current.id,
        userId,
        eventType: 'manual_plan_upgrade',
        payload: { planCode }
      }
    });
  }

  return { checkoutUrl, planCode };
}
