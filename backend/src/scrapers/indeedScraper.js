import { withBrowser, pause } from './baseScraper.js';
import { env } from '../config/env.js';

export async function scrapeIndeedJobs() {
  return withBrowser(async (page) => {
    const params = new URLSearchParams({
      q: env.jobSearchQuery,
      l: `${env.jobSearchLocation}, ${env.jobSearchCountry}`
    });
    const url = `https://ke.indeed.com/jobs?${params.toString()}`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await pause(env.scraperRateLimitMs);

    return page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('[data-testid="job_seen_beacon"]')).slice(0, 25);
      return cards.map((card, idx) => ({
        source: 'indeed',
        externalId: card.getAttribute('data-jk') || `indeed-${idx}`,
        jobTitle: card.querySelector('h2 a span')?.textContent?.trim() || 'Unknown',
        company: card.querySelector('[data-testid="company-name"]')?.textContent?.trim() || 'Unknown',
        location: card.querySelector('[data-testid="text-location"]')?.textContent?.trim() || null,
        salary: card.querySelector('.salary-snippet-container')?.textContent?.trim() || null,
        jobDescription: card.textContent?.trim() || '',
        applicationLink: card.querySelector('h2 a')?.href || '',
        postedDate: null
      }));
    });
  });
}
