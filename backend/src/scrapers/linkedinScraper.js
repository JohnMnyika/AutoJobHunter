import { withBrowser, pause } from './baseScraper.js';
import { env } from '../config/env.js';

export async function scrapeLinkedInJobs() {
  return withBrowser(async (page) => {
    const params = new URLSearchParams({
      keywords: env.jobSearchQuery,
      location: `${env.jobSearchLocation}, ${env.jobSearchCountry}`
    });
    const url = `https://www.linkedin.com/jobs/search/?${params.toString()}`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await pause(env.scraperRateLimitMs);

    return page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.base-search-card')).slice(0, 25);
      return cards.map((card, idx) => ({
        source: 'linkedin',
        externalId: card.getAttribute('data-entity-urn') || `linkedin-${idx}`,
        jobTitle: card.querySelector('.base-search-card__title')?.textContent?.trim() || 'Unknown',
        company: card.querySelector('.base-search-card__subtitle')?.textContent?.trim() || 'Unknown',
        location: card.querySelector('.job-search-card__location')?.textContent?.trim() || null,
        salary: null,
        jobDescription: card.textContent?.trim() || '',
        applicationLink: card.querySelector('a.base-card__full-link')?.href || '',
        postedDate: null
      }));
    });
  });
}
