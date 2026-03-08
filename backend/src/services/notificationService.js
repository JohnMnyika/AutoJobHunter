import nodemailer from 'nodemailer';
import Twilio from 'twilio';
import { prisma } from '../config/db.js';
import { env } from '../config/env.js';

const mailer = env.smtpHost
  ? nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      auth: env.smtpUser ? { user: env.smtpUser, pass: env.smtpPass } : undefined
    })
  : null;

const twilioClient = env.twilioSid && env.twilioToken ? Twilio(env.twilioSid, env.twilioToken) : null;

async function sendTelegram(chatId, text) {
  if (!env.telegramBotToken || !chatId) return false;
  const res = await fetch(`https://api.telegram.org/bot${env.telegramBotToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text })
  });
  return res.ok;
}

export async function sendNotification({ tenantId, userId, message, type }) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;
  let effectiveTenantId = tenantId;
  if (!effectiveTenantId) {
    const membership = await prisma.organizationUser.findFirst({ where: { userId } });
    if (!membership) return;
    effectiveTenantId = membership.organizationId;
  }

  const payloads = [];

  if (mailer) {
    await mailer.sendMail({
      from: env.emailFrom,
      to: user.email,
      subject: `[AutoJobHunter] ${type}`,
      text: message
    });
    payloads.push({ channel: 'EMAIL' });
  }

  if (user.telegramChatId) {
    const ok = await sendTelegram(user.telegramChatId, message);
    if (ok) payloads.push({ channel: 'TELEGRAM' });
  }

  if (twilioClient && user.phone && env.twilioFromNumber) {
    await twilioClient.messages.create({
      from: env.twilioFromNumber,
      to: user.phone,
      body: message
    });
    payloads.push({ channel: 'SMS' });
  }

  if (!payloads.length) {
    payloads.push({ channel: 'EMAIL' });
  }

  for (const p of payloads) {
    await prisma.notification.create({
      data: {
        organizationId: effectiveTenantId,
        userId,
        channel: p.channel,
        type,
        message,
        sent: true,
        sentAt: new Date()
      }
    });
  }

  await prisma.billingEvent.create({
    data: {
      organizationId: effectiveTenantId,
      userId,
      eventType: 'notification_sent',
      payload: { type, channels: payloads.map((p) => p.channel) }
    }
  });
}
