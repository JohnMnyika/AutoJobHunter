import { withBrowser, pause } from './baseScraper.js';
import { env } from '../config/env.js';

export async function scrapeGlassdoorJobs() {
  return withBrowser(async (page) => {
    const params = new URLSearchParams({
      sc: 'keyword',
      sc_keyword: env.jobSearchQuery,
      locT: 'C',
      locKeyword: `${env.jobSearchLocation}, ${env.jobSearchCountry}`
    });
    const url = `https://www.glassdoor.com/Job/jobs.htm?${params.toString()}`;
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await pause(env.scraperRateLimitMs);

    return page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('li.JobsList_jobListItem__wjTHv')).slice(0, 25);
      return cards.map((card, idx) => ({
        source: 'glassdoor',
        externalId: card.getAttribute('data-id') || `glassdoor-${idx}`,
        jobTitle: card.querySelector('a.JobCard_jobTitle__GLyJ1')?.textContent?.trim() || 'Unknown',
        company: card.querySelector('a.EmployerProfile_compactEmployerName__LE242')?.textContent?.trim() || 'Unknown',
        location: card.querySelector('.JobCard_location__N_iYE')?.textContent?.trim() || null,
        salary: card.querySelector('.JobCard_salaryEstimate__QpbTW')?.textContent?.trim() || null,
        jobDescription: card.textContent?.trim() || '',
        applicationLink: card.querySelector('a.JobCard_jobTitle__GLyJ1')?.href || '',
        postedDate: null
      }));
    });
  });
}
