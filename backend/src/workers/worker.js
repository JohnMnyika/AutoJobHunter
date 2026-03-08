import { Worker } from 'bullmq';
import { redisConnection } from '../config/redis.js';
import { logger } from '../utils/logger.js';
import { runScrapingCycle } from '../services/scrapeService.js';
import { matchJobsForUser } from '../services/matchingService.js';
import { autoApply } from '../services/applyService.js';
import { sendNotification } from '../services/notificationService.js';
import { registerRepeatableJobs } from '../queues/queues.js';

const common = { connection: redisConnection, concurrency: 2 };

new Worker(
  'scrape-jobs',
  async (job) => {
    logger.info('Running scrape cycle', job.id);
    return runScrapingCycle();
  },
  common
);

new Worker(
  'match-jobs',
  async (job) => {
    logger.info('Running match for user', job.data.userId);
    return matchJobsForUser(job.data.userId);
  },
  common
);

new Worker(
  'auto-apply',
  async (job) => {
    logger.info('Running auto apply', job.data.jobId);
    return autoApply(job.data);
  },
  { connection: redisConnection, concurrency: 1 }
);

new Worker(
  'notifications',
  async (job) => sendNotification(job.data),
  { connection: redisConnection, concurrency: 5 }
);

registerRepeatableJobs()
  .then(() => logger.info('Worker online and repeat jobs registered'))
  .catch((e) => logger.error(e));
