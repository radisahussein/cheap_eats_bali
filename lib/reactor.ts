import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { ipHashSalt } from "./env";

const hash = (who: string) =>
  createHash("sha256").update(`${ipHashSalt}:${who}`).digest("hex");

/**
 * What one reaction is deduped by: the account when signed in, the salted hash of
 * the IP address otherwise. Only the hash is stored, never the address.
 */
export async function reactorHash(userId: string | null): Promise<string> {
  if (userId) return hash(`user:${userId}`);
  const sent = await headers();
  const ip =
    sent.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    sent.get("x-real-ip") ??
    "unknown";
  return hash(`ip:${ip}`);
}
