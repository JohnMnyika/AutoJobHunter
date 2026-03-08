import { getOrgUsageSnapshot } from '../services/usageService.js';

export async function getUsage(req, res, next) {
  try {
    const usage = await getOrgUsageSnapshot(req.tenantId);
    return res.json(usage);
  } catch (e) {
    return next(e);
  }
}
