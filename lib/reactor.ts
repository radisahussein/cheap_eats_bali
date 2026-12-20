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
  // The last forwarded address is the one the nearest proxy saw; the first can be set by the visitor.
  const ip =
    sent.get("x-real-ip") ??
    sent.get("x-forwarded-for")?.split(",").at(-1)?.trim() ??
    "unknown";
  return hash(`ip:${ip}`);
}
