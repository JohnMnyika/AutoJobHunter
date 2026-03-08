import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, next) {
  logger.error(err);
  if (res.headersSent) {
    return next(err);
  }
  return res.status(500).json({ error: err.message || 'Internal server error' });
}
