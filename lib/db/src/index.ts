import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL must be configured in the deployment environment.");
}

// Reuse the pool across warm Vercel function invocations and cap each instance
// to one DB connection to reduce connection pressure on Neon.
const globalForDb = globalThis as typeof globalThis & { clinicDbPool?: InstanceType<typeof Pool> };
export const pool = globalForDb.clinicDbPool ?? new Pool({
  connectionString: databaseUrl,
  max: 1,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 10_000,
  allowExitOnIdle: true,
});
globalForDb.clinicDbPool = pool;

export const db = drizzle(pool, { schema });

export * from "./schema";
