import dotenv from 'dotenv';

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  openAiApiKey: process.env.OPENAI_API_KEY,
  openAiEmbeddingModel: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
  openAiChatModel: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  smtpHost: process.env.SMTP_HOST,
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  emailFrom: process.env.EMAIL_FROM || 'noreply@autojobhunter.local',
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN,
  twilioSid: process.env.TWILIO_ACCOUNT_SID,
  twilioToken: process.env.TWILIO_AUTH_TOKEN,
  twilioFromNumber: process.env.TWILIO_FROM_NUMBER,
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
  stripeProPriceId: process.env.STRIPE_PRO_PRICE_ID,
  appBaseUrl: process.env.APP_BASE_URL || 'http://localhost:3000',
  jobSearchQuery: process.env.JOB_SEARCH_QUERY || 'software engineer',
  jobSearchLocation: process.env.JOB_SEARCH_LOCATION || 'Nairobi',
  jobSearchCountry: process.env.JOB_SEARCH_COUNTRY || 'Kenya',
  scraperRateLimitMs: Number(process.env.SCRAPER_RATE_LIMIT_MS || 1200),
  autoApplyMinScore: Number(process.env.AUTO_APPLY_MIN_SCORE || 70),
  playwrightHeadless: String(process.env.PLAYWRIGHT_HEADLESS || 'true') === 'true'
};
