import { headers } from "next/headers";

/** The three groups the growth plan reads visits by. */
type RegionGroup = "bali" | "indonesia" | "abroad";

/** Vercel names Bali's province by its ISO 3166-2 code, ID-BA. */
const BALI = { country: "ID", region: "BA" };

/**
 * Where a visit comes from in three groups, from the host's location headers: coarse enough to say where visits come
 * from without saying who. Empty where the host sends no country.
 */
export async function visitorRegion(): Promise<{ region?: RegionGroup }> {
  const sent = await headers();
  // Anything but a short code is dropped, so a forged header cannot put free text into the analytics.
  const code = (value: string | null) =>
    value && /^[A-Za-z0-9]{1,3}$/.test(value) ? value.toUpperCase() : null;
  const country = code(sent.get("x-vercel-ip-country"));
  if (!country) return {};
  if (country !== BALI.country) return { region: "abroad" };
  return {
    region:
      code(sent.get("x-vercel-ip-country-region")) === BALI.region
        ? "bali"
        : "indonesia",
  };
}
