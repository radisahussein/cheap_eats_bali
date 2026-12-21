import { headers } from "next/headers";

/**
 * The visitor's country and region as the host's proxy reports them, such as "ID-BA" for Bali: coarse enough to say
 * where visits come from without saying who. Empty where the host sends neither header.
 */
export async function visitorRegion(): Promise<Record<string, string>> {
  const sent = await headers();
  const country = sent.get("x-vercel-ip-country");
  const region = sent.get("x-vercel-ip-country-region");
  // Anything but a short code is dropped, so a forged header cannot put free text into the analytics.
  const code = (value: string | null) =>
    value && /^[A-Za-z0-9]{1,3}$/.test(value) ? value.toUpperCase() : null;
  const [c, r] = [code(country), code(region)];
  return c ? { region: r ? `${c}-${r}` : c } : {};
}
