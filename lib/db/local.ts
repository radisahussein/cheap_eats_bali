import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { loadsSampleData } from "../env";
import * as schema from "./schema";
import { seed } from "./seed";

async function open(): Promise<PGlite> {
  const client = new PGlite();
  const db = drizzle({ client, schema });
  await migrate(db, {
    migrationsFolder: path.join(process.cwd(), "drizzle/migrations"),
  });
  if (loadsSampleData) await seed(db);
  return client;
}

/** An in-memory Postgres with the real migrations and, where loadsSampleData allows, the sample data; it starts on the first query and resets when the process restarts. */
export function createLocalDb() {
  let ready: Promise<PGlite> | undefined;
  const client = () => {
    ready ??= open();
    return ready;
  };
  // drizzle's PGlite session only calls query() and transaction(), so this
  // stand-in holds every query until the migrations and seed have finished.
  const deferred = {
    query: async (...args: Parameters<PGlite["query"]>) =>
      (await client()).query(...args),
    transaction: async (...args: Parameters<PGlite["transaction"]>) =>
      (await client()).transaction(...args),
  };
  return drizzle({ client: deferred as unknown as PGlite, schema });
}
