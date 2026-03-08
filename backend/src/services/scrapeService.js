import { prisma } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { scrapeLinkedInJobs } from '../scrapers/linkedinScraper.js';
import { scrapeIndeedJobs } from '../scrapers/indeedScraper.js';
import { scrapeGlassdoorJobs } from '../scrapers/glassdoorScraper.js';
import { scrapeRemoteOkJobs } from '../scrapers/remoteOkScraper.js';
import { scrapeWellfoundJobs } from '../scrapers/wellfoundScraper.js';
import { matchQueue } from '../queues/queues.js';

export async function runScrapingCycle() {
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
      scraped.push(...jobs.filter((j) => j.applicationLink));
    } catch (error) {
      logger.warn(`Scraper failed: ${fn.name}`, error.message);
    }
  }

  let stored = 0;
  for (const job of scraped) {
    try {
      await prisma.job.upsert({
        where: {
          source_externalId: {
            source: job.source,
            externalId: job.externalId || `${job.source}-${job.applicationLink}`
          }
        },
        create: {
          ...job,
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

  const users = await prisma.user.findMany({ select: { id: true } });
  for (const user of users) {
    await matchQueue.add('match-user-jobs', { userId: user.id }, { removeOnComplete: 200, removeOnFail: 200 });
  }

  return { scraped: scraped.length, stored, usersQueued: users.length };
}
