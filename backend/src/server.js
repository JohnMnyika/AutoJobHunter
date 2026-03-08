import { app } from './app.js';
import { env } from './config/env.js';
import { registerRepeatableJobs } from './queues/queues.js';
import { logger } from './utils/logger.js';

app.listen(env.port, async () => {
  await registerRepeatableJobs();
  logger.info(`API running on :${env.port}`);
});
