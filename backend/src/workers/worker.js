import { Worker } from 'bullmq';
import { redisConnection } from '../config/redis.js';
import { logger } from '../utils/logger.js';
import { enqueueTenantScrapeJobs, runScrapingCycle } from '../services/scrapeService.js';
import { matchJobsForUser } from '../services/matchingService.js';
import { autoApply } from '../services/applyService.js';
import { sendNotification } from '../services/notificationService.js';
import { registerRepeatableJobs } from '../queues/queues.js';
import { prisma } from '../config/db.js';

const common = { connection: redisConnection, concurrency: 2 };

function attachObservability(worker, queueName) {
  worker.on('failed', async (job, err) => {
    logger.error(`${queueName} job failed`, job?.id, err?.message);
    if (job?.data?.tenantId) {
      await prisma.billingEvent.create({
        data: {
          organizationId: job.data.tenantId,
          userId: job.data.userId || null,
          eventType: 'queue_job_failed',
          payload: { queueName, jobName: job.name, error: err?.message || 'unknown' }
        }
      });
    }
  });

  worker.on('completed', async (job) => {
    if (job?.data?.tenantId) {
      await prisma.billingEvent.create({
        data: {
          organizationId: job.data.tenantId,
          userId: job.data.userId || null,
          eventType: 'queue_job_completed',
          payload: { queueName, jobName: job.name }
        }
      });
    }
  });
}

const workers = [
  new Worker(
    'scrape-jobs',
    async (job) => {
      logger.info('Running scrape cycle', job.id, job.name);
      if (job.name === 'scrape-cycle') return enqueueTenantScrapeJobs();
      return runScrapingCycle(job.data.tenantId);
    },
    common
  ),
  new Worker(
    'match-jobs',
    async (job) => {
      logger.info('Running match for user', job.data.userId, 'tenant', job.data.tenantId);
      return matchJobsForUser(job.data.tenantId, job.data.userId);
    },
    common
  ),
  new Worker(
    'auto-apply',
    async (job) => {
      logger.info('Running auto apply', job.data.jobId, 'tenant', job.data.tenantId);
      return autoApply(job.data);
    },
    { connection: redisConnection, concurrency: 1 }
  ),
  new Worker(
    'notifications',
    async (job) => sendNotification(job.data),
    { connection: redisConnection, concurrency: 5 }
  )
];

for (const w of workers) {
  attachObservability(w, w.name);
}

registerRepeatableJobs()
  .then(() => logger.info('Worker online and repeat jobs registered'))
  .catch((e) => logger.error(e));
