/**
 * Demo data for local development (AUTH_MODE=local).
 * Idempotent: creates the demo user if missing and adds sample portfolios only when
 * the user has none, so it never overwrites anything you created in the UI.
 *
 *   pnpm --filter api db:seed
 */
import { resolve } from 'path';
import { config as loadEnv } from 'dotenv';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { AssetType, PrismaClient } from '../src/generated/prisma';
import { LOCAL_DEMO_USER } from '../src/auth/auth-mode';
import { buildPoolConfig } from '../src/prisma/pool-config';

loadEnv({ path: resolve(__dirname, '../../../.env') });

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

const DEMO_PORTFOLIOS: {
  name: string;
  assets: {
    type: AssetType;
    symbol: string;
    amount: number;
    days: number;
    description?: string;
  }[];
}[] = [
  {
    name: 'Long-term growth',
    assets: [
      {
        type: AssetType.STOCK,
        symbol: 'AAPL',
        amount: 12,
        days: 400,
        description: 'Core holding',
      },
      { type: AssetType.STOCK, symbol: 'MSFT', amount: 8, days: 320 },
      { type: AssetType.STOCK, symbol: 'NVDA', amount: 15, days: 180 },
      {
        type: AssetType.CRYPTO,
        symbol: 'BTC',
        amount: 0.15,
        days: 250,
        description: 'Cold wallet',
      },
      {
        type: AssetType.METAL,
        symbol: 'XAU',
        amount: 2,
        days: 500,
        description: 'Physical gold coins',
      },
    ],
  },
  {
    name: 'Emergency fund',
    assets: [
      { type: AssetType.CASH, symbol: 'EUR', amount: 5000, days: 90 },
      { type: AssetType.CASH, symbol: 'PLN', amount: 12000, days: 60 },
      { type: AssetType.CRYPTO, symbol: 'ETH', amount: 1.2, days: 30 },
    ],
  },
];

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not set');

  const prisma = new PrismaClient({
    adapter: new PrismaPg(new Pool(buildPoolConfig(connectionString))),
  });

  try {
    const user = await prisma.user.upsert({
      where: { cognitoSub: LOCAL_DEMO_USER.sub },
      create: { cognitoSub: LOCAL_DEMO_USER.sub, email: LOCAL_DEMO_USER.email },
      update: {},
    });

    const existing = await prisma.portfolio.count({
      where: { userId: user.id },
    });
    if (existing > 0) {
      console.log(
        `Demo user already has ${existing} portfolio(s) – nothing to seed.`,
      );
      return;
    }

    for (const p of DEMO_PORTFOLIOS) {
      await prisma.portfolio.create({
        data: {
          name: p.name,
          userId: user.id,
          assets: {
            create: p.assets.map((a) => ({
              type: a.type,
              symbol: a.symbol,
              amount: a.amount,
              purchaseDate: daysAgo(a.days),
              description: a.description,
            })),
          },
        },
      });
    }
    console.log(
      `Seeded ${DEMO_PORTFOLIOS.length} portfolios for ${LOCAL_DEMO_USER.email}.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
