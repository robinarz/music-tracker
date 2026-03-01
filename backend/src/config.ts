import { z } from 'zod';

const envSchema = z.object({
  PORT: z.string().default('3000'),
  DATABASE_TYPE: z.enum(['sqlite', 'postgres']).default('sqlite'),
  DATABASE_PATH: z.string().default('./tracker.db'),
  POSTGRES_URL: z.string().optional(),
  DISCOGS_TOKEN: z.string().optional(),
  DISCOGS_USER_AGENT: z.string().default('VinylCDTracker/1.0'),
  RAKUTEN_APP_ID: z.string().optional(),
  RAKUTEN_AFFILIATE_ID: z.string().optional(),
  PRICE_CHECK_INTERVAL: z.string().default('86400000'),
  PRICE_CHECK_ENABLED: z.string().default('true'),
  TELEGRAM_BOT_TOKEN: z.string().optional(),
  TELEGRAM_CHAT_ID: z.string().optional(),
});

const parseEnv = () => {
  const env = {
    PORT: process.env.PORT,
    DATABASE_TYPE: process.env.DATABASE_TYPE,
    DATABASE_PATH: process.env.DATABASE_PATH,
    POSTGRES_URL: process.env.POSTGRES_URL,
    DISCOGS_TOKEN: process.env.DISCOGS_TOKEN,
    DISCOGS_USER_AGENT: process.env.DISCOGS_USER_AGENT,
    RAKUTEN_APP_ID: process.env.RAKUTEN_APP_ID,
    RAKUTEN_AFFILIATE_ID: process.env.RAKUTEN_AFFILIATE_ID,
    PRICE_CHECK_INTERVAL: process.env.PRICE_CHECK_INTERVAL,
    PRICE_CHECK_ENABLED: process.env.PRICE_CHECK_ENABLED,
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID,
  };

  return envSchema.parse(env);
};

const env = parseEnv();

export const config = {
  port: parseInt(env.PORT),
  database: {
    type: env.DATABASE_TYPE as 'sqlite' | 'postgres',
    path: env.DATABASE_PATH,
    postgresUrl: env.POSTGRES_URL,
  },
  databasePath: env.DATABASE_PATH,
  discogs: {
    token: env.DISCOGS_TOKEN,
    userAgent: env.DISCOGS_USER_AGENT,
  },
  rakuten: {
    appId: env.RAKUTEN_APP_ID,
    affiliateId: env.RAKUTEN_AFFILIATE_ID,
  },
  priceCheck: {
    interval: parseInt(env.PRICE_CHECK_INTERVAL),
    enabled: env.PRICE_CHECK_ENABLED === 'true',
  },
  telegram: {
    botToken: env.TELEGRAM_BOT_TOKEN,
    chatId: env.TELEGRAM_CHAT_ID,
  },
};
