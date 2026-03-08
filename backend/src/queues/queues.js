import { Queue } from 'bullmq';
import { redisConnection } from '../config/redis.js';

export const scrapeQueue = new Queue('scrape-jobs', { connection: redisConnection });
export const matchQueue = new Queue('match-jobs', { connection: redisConnection });
export const autoApplyQueue = new Queue('auto-apply', { connection: redisConnection });
export const notifyQueue = new Queue('notifications', { connection: redisConnection });

export async function registerRepeatableJobs() {
  await scrapeQueue.upsertJobScheduler(
    'scrape-every-6-hours',
    { every: 6 * 60 * 60 * 1000 },
    { name: 'scrape-cycle', data: {} }
  );
}

export async function getQueueMetrics() {
  const [scrape, match, autoApply, notify] = await Promise.all([
    scrapeQueue.getJobCounts(),
    matchQueue.getJobCounts(),
    autoApplyQueue.getJobCounts(),
    notifyQueue.getJobCounts()
  ]);

  return { scrape, match, autoApply, notify };
}
