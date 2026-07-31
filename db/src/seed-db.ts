import { prisma } from "./prisma";

async function dropMaterializedViews() {
  await prisma.$executeRawUnsafe(`DROP MATERIALIZED VIEW IF EXISTS klines_1m`);
  await prisma.$executeRawUnsafe(`DROP MATERIALIZED VIEW IF EXISTS klines_1h`);
}

async function createHypertableAndViews() {
  await prisma.$executeRawUnsafe(`
    SELECT create_hypertable('tata_prices', 'time', 'price', 2, if_not_exists => TRUE);
  `);

  await prisma.$executeRawUnsafe(`
    CREATE MATERIALIZED VIEW IF NOT EXISTS klines_1m AS
    SELECT
      time_bucket('1 minute', time) AS bucket,
      first(price, time) AS open,
      max(price) AS high,
      min(price) AS low,
      last(price, time) AS close,
      sum(volume) AS volume,
      currency_code
    FROM tata_prices
    GROUP BY bucket, currency_code;
  `);

  await prisma.$executeRawUnsafe(`
    CREATE MATERIALIZED VIEW IF NOT EXISTS klines_1h AS
    SELECT
      time_bucket('1 hour', time) AS bucket,
      first(price, time) AS open,
      max(price) AS high,
      min(price) AS low,
      last(price, time) AS close,
      sum(volume) AS volume,
      currency_code
    FROM tata_prices
    GROUP BY bucket, currency_code;
  `);
}

async function initializeDB() {
  await dropMaterializedViews();
  await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "tata_prices" CASCADE`);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE "tata_prices" (
      time            TIMESTAMPTZ(6) NOT NULL,
      price           DOUBLE PRECISION NOT NULL,
      volume          DOUBLE PRECISION,
      currency_code   VARCHAR(10),
      CONSTRAINT tata_prices_pkey PRIMARY KEY (time, price)
    );
  `);

  await createHypertableAndViews();
  console.log("Database initialized successfully");
}

initializeDB()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
