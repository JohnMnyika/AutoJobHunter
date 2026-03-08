import { prisma } from '../config/db.js';
import { upgradeSubscription } from '../services/billingService.js';
import Stripe from 'stripe';
import { env } from '../config/env.js';

const stripe = env.stripeSecretKey ? new Stripe(env.stripeSecretKey) : null;

export async function upgradePlan(req, res, next) {
  try {
    const result = await upgradeSubscription({
      organizationId: req.tenantId,
      userId: req.userId,
      planCode: req.body.planCode
    });
    return res.json(result);
  } catch (e) {
    return next(e);
  }
}

export async function getSubscription(req, res, next) {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { organizationId: req.tenantId },
      include: { plan: true }
    });
    return res.json({ subscription });
  } catch (e) {
    return next(e);
  }
}

export async function stripeWebhook(req, res, next) {
  try {
    let event = req.body;

    if (stripe && env.stripeWebhookSecret && req.headers['stripe-signature']) {
      event = stripe.webhooks.constructEvent(req.rawBody, req.headers['stripe-signature'], env.stripeWebhookSecret);
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const organizationId = session.metadata?.organizationId;
      const planCode = session.metadata?.planCode || 'PRO';
      if (organizationId) {
        const plan = await prisma.plan.findUnique({ where: { code: planCode } });
        if (plan) {
          await prisma.subscription.update({
            where: { organizationId },
            data: {
              planId: plan.id,
              status: 'ACTIVE',
              stripeSubscriptionId: session.subscription || null,
              stripeCustomerId: session.customer || null
            }
          });
        }
        await prisma.billingEvent.create({
          data: {
            organizationId,
            eventType: event.type,
            providerEventId: event.id,
            payload: session
          }
        });
      }
    }

    return res.json({ received: true });
  } catch (e) {
    return next(e);
  }
}
