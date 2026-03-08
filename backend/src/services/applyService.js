import { chromium } from 'playwright';
import { prisma } from '../config/db.js';
import { env } from '../config/env.js';
import { notifyQueue } from '../queues/queues.js';

async function fillBestEffort(page, selectorCandidates, value) {
  for (const selector of selectorCandidates) {
    const el = page.locator(selector).first();
    if (await el.count()) {
      await el.fill(value);
      return true;
    }
  }
  return false;
}

export async function autoApply({ userId, jobId, cvId }) {
  const [user, job, cv] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.job.findUnique({ where: { id: jobId } }),
    prisma.cv.findUnique({ where: { id: cvId } })
  ]);

  if (!user || !job || !cv) throw new Error('Application context missing');

  const browser = await chromium.launch({ headless: env.playwrightHeadless });
  const page = await browser.newPage();
  let logs = [];

  try {
    await page.goto(job.applicationLink, { waitUntil: 'domcontentloaded', timeout: 45000 });
    logs.push('Opened application link');

    await fillBestEffort(page, ['input[name="name"]', 'input#name', 'input[autocomplete="name"]'], user.fullName);
    await fillBestEffort(page, ['input[type="email"]', 'input[name="email"]'], user.email);
    if (user.phone) {
      await fillBestEffort(page, ['input[type="tel"]', 'input[name="phone"]'], user.phone);
    }

    const upload = page.locator('input[type="file"]').first();
    if (await upload.count()) {
      await upload.setInputFiles(cv.filePath);
      logs.push('Uploaded CV');
    }

    const submitSelectors = ['button[type="submit"]', 'input[type="submit"]', 'button:has-text("Apply")', 'button:has-text("Submit")'];
    let submitted = false;
    for (const selector of submitSelectors) {
      const btn = page.locator(selector).first();
      if (await btn.count()) {
        await btn.click();
        submitted = true;
        logs.push(`Submitted via ${selector}`);
        break;
      }
    }

    await prisma.application.upsert({
      where: { userId_jobId: { userId, jobId } },
      create: {
        userId,
        jobId,
        cvId,
        status: submitted ? 'APPLIED' : 'FAILED',
        appliedAt: submitted ? new Date() : null,
        botLogs: logs.join('\n')
      },
      update: {
        cvId,
        status: submitted ? 'APPLIED' : 'FAILED',
        appliedAt: submitted ? new Date() : null,
        botLogs: logs.join('\n')
      }
    });

    if (submitted) {
      await notifyQueue.add('notify-applied', {
        userId,
        message: `Application submitted: ${job.jobTitle} at ${job.company}`,
        type: 'JOB_APPLIED'
      });
    }

    return { submitted, logs };
  } finally {
    await browser.close();
  }
}
