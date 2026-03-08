import { withBrowser, pause } from './baseScraper.js';
import { env } from '../config/env.js';

export async function scrapeRemoteOkJobs() {
  return withBrowser(async (page) => {
    const slug = env.jobSearchQuery.toLowerCase().trim().replace(/\s+/g, '-');
    const url = `https://remoteok.com/remote-${slug}-jobs`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await pause(env.scraperRateLimitMs);

    return page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('tr.job')).slice(0, 25);
      return cards.map((card, idx) => ({
        source: 'remoteok',
        externalId: card.getAttribute('data-id') || `remoteok-${idx}`,
        jobTitle: card.querySelector('h2')?.textContent?.trim() || 'Unknown',
        company: card.querySelector('h3')?.textContent?.trim() || 'Unknown',
        location: card.querySelector('.location')?.textContent?.trim() || 'Remote',
        salary: card.querySelector('.salary')?.textContent?.trim() || null,
        jobDescription: card.textContent?.trim() || '',
        applicationLink: card.querySelector('a.preventLink')?.href || '',
        postedDate: null
      }));
    });
  });
}
