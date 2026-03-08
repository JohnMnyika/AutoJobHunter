import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { scrapeLinkedInJobs } from '../scrapers/linkedinScraper.js';
import { scrapeIndeedJobs } from '../scrapers/indeedScraper.js';
import { scrapeGlassdoorJobs } from '../scrapers/glassdoorScraper.js';
import { scrapeRemoteOkJobs } from '../scrapers/remoteOkScraper.js';
import { scrapeWellfoundJobs } from '../scrapers/wellfoundScraper.js';
import { matchQueue, scrapeQueue } from '../queues/queues.js';
import { env } from '../config/env.js';

function isTenantLocationRelevant(location = '') {
  const text = String(location || '').toLowerCase();
  if (!text) return true;
  if (text.includes('remote')) return true;
  if (text.includes(env.jobSearchCountry.toLowerCase())) return true;
  if (text.includes(env.jobSearchLocation.toLowerCase())) return true;
  return false;
}

export async function runScrapingCycle(organizationId) {
  const runners = [
    scrapeLinkedInJobs,
    scrapeIndeedJobs,
    scrapeGlassdoorJobs,
    scrapeRemoteOkJobs,
    scrapeWellfoundJobs
  ];

  const scraped = [];
  for (const fn of runners) {
    try {
      const jobs = await fn();
      scraped.push(...jobs.filter((j) => j.applicationLink && isTenantLocationRelevant(j.location)));
    } catch (error) {
      logger.warn(`Scraper failed: ${fn.name}`, error.message);
      await prisma.billingEvent.create({
        data: {
          organizationId,
          eventType: 'scraper_error',
          payload: { scraper: fn.name, error: error.message }
        }
      });
    }
  }

  let stored = 0;
  for (const job of scraped) {
    try {
      await prisma.job.upsert({
        where: {
          organizationId_source_externalId: {
            organizationId,
            source: job.source,
            externalId: job.externalId || `${job.source}-${job.applicationLink}`
          }
        },
        create: {
          ...job,
          organizationId,
          externalId: job.externalId || `${job.source}-${job.applicationLink}`,
          postedDate: job.postedDate ? new Date(job.postedDate) : null
        },
        update: {
          ...job,
          postedDate: job.postedDate ? new Date(job.postedDate) : null
        }
      });
      stored += 1;
    } catch (e) {
      logger.warn('Failed to store job', e.message);
    }
  }

  const users = await prisma.organizationUser.findMany({
    where: { organizationId },
    select: { userId: true }
  });

  for (const user of users) {
    await matchQueue.add(
      'match-user-jobs',
      { tenantId: organizationId, userId: user.userId },
      { removeOnComplete: 200, removeOnFail: 200 }
    );
  }

  return { tenantId: organizationId, scraped: scraped.length, stored, usersQueued: users.length };
}

export async function enqueueTenantScrapeJobs() {
  const organizations = await prisma.organization.findMany({ select: { id: true } });
  for (const org of organizations) {
    await scrapeQueue.add('scrape-tenant-jobs', { tenantId: org.id }, { removeOnComplete: 50, removeOnFail: 50 });
  }
  return { queuedOrganizations: organizations.length };
}
