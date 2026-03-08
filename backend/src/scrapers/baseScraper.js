import { chromium } from 'playwright';
import { env } from '../config/env.js';

export async function withBrowser(fn) {
  const browser = await chromium.launch({ headless: env.playwrightHeadless });
  const page = await browser.newPage();
  try {
    return await fn(page);
  } finally {
    await browser.close();
  }
}

export async function pause(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
