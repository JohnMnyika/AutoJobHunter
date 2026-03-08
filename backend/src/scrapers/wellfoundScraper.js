import { withBrowser, pause } from './baseScraper.js';
import { env } from '../config/env.js';

export async function scrapeWellfoundJobs() {
  return withBrowser(async (page) => {
    const params = new URLSearchParams({
      q: env.jobSearchQuery,
      location: `${env.jobSearchLocation}, ${env.jobSearchCountry}`
    });
    const url = `https://wellfound.com/jobs?${params.toString()}`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await pause(env.scraperRateLimitMs);

    return page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('[data-test="StartupResult"]')).slice(0, 25);
      return cards.map((card, idx) => ({
        source: 'wellfound',
        externalId: card.getAttribute('data-startup-id') || `wellfound-${idx}`,
        jobTitle: card.querySelector('a[data-test="startup-link"]')?.textContent?.trim() || 'Unknown',
        company: card.querySelector('h2')?.textContent?.trim() || 'Unknown',
        location: card.querySelector('[class*="location"]')?.textContent?.trim() || 'Remote',
        salary: card.querySelector('[class*="salary"]')?.textContent?.trim() || null,
        jobDescription: card.textContent?.trim() || '',
        applicationLink: card.querySelector('a[href*="/jobs/"]')?.href || '',
        postedDate: null
      }));
    });
  });
}
