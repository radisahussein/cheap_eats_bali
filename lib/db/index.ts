import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { env } from "../env";
import { createLocalDb } from "./local";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const createDb = (): Db =>
  env.DATABASE_URL
    ? drizzle(neon(env.DATABASE_URL), { schema })
    : createLocalDb();

// Next can evaluate this module more than once per process; two local
// databases would not see each other's writes, so keep one per process.
const cache = globalThis as { cheapEatsDb?: Db };
cache.cheapEatsDb ??= createDb();
export const db: Db = cache.cheapEatsDb;
