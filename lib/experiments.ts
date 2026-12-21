import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { env, ipHashSalt } from "./env";

/**
 * The two site tests of the growth plan. Each splits visitors between the current version, listed first, and one
 * other. A test that is switched off shows everyone the current version.
 */
const EXPERIMENTS = {
  /** Phone home page: map first (current) or list first. */
  homeView: {
    variants: ["map", "list"],
    on: env.EXPERIMENT_HOME_VIEW === "on",
  },
  /** Place page: a share icon (current) or a labelled WhatsApp button. */
  shareButton: {
    variants: ["icon", "whatsapp"],
    on: env.EXPERIMENT_SHARE_BUTTON === "on",
  },
} as const;
type ExperimentName = keyof typeof EXPERIMENTS;

/**
 * Picks a version from a hash of the visitor's address and browser, so the same visitor keeps their version with no
 * cookie and no stored record. Visitors behind one shared address on one browser model share a version.
 */
export function pickVariant(
  name: ExperimentName,
  who: string,
  on = EXPERIMENTS[name].on,
): string {
  const { variants } = EXPERIMENTS[name];
  if (!on) return variants[0];
  const digest = createHash("sha256")
    .update(`${ipHashSalt}:${name}:${who}`)
    .digest();
  return variants[digest.readUInt32BE(0) % variants.length];
}

async function visitor() {
  const sent = await headers();
  const ip =
    sent.get("x-real-ip") ??
    sent.get("x-forwarded-for")?.split(",").at(-1)?.trim() ??
    "unknown";
  return `${ip}:${sent.get("user-agent") ?? ""}`;
}

export async function variantFor(name: ExperimentName) {
  return pickVariant(name, await visitor());
}

/**
 * PostHog reads a property named $feature/<key> as the version a visitor saw, which is how its experiments work out
 * results for a test that assigns versions itself instead of through a feature flag.
 */
const FEATURE_KEYS: Record<ExperimentName, string> = {
  homeView: "$feature/home-view",
  shareButton: "$feature/share-button",
};

/** The versions of every test that is on, as event properties; empty while all are off. */
export async function runningExperiments(): Promise<Record<string, string>> {
  const who = await visitor();
  return Object.fromEntries(
    (Object.keys(EXPERIMENTS) as ExperimentName[])
      .filter((name) => EXPERIMENTS[name].on)
      .map((name) => [FEATURE_KEYS[name], pickVariant(name, who)]),
  );
}
