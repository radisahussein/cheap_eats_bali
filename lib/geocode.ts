// Zod Mini: the submit form searches addresses in the browser, where full Zod adds about 60 KB.
import * as z from "zod/mini";
import { BALI_BOUNDS } from "./constants";
import { locationSchema } from "./validations/place";

const RESULTS = 5;

/** The search address for a Nominatim-style geocoder, held to Bali; a provider's own parameters, such as a key, stay. */
export function addressSearchUrl(base: string, query: string, locale: string) {
  const url = new URL(base);
  const { west, north, east, south } = BALI_BOUNDS;
  for (const [name, value] of Object.entries({
    q: query,
    format: "jsonv2",
    limit: String(RESULTS),
    countrycodes: "id",
    viewbox: [west, north, east, south].join(","),
    bounded: "1",
    "accept-language": locale,
  })) {
    url.searchParams.set(name, value);
  }
  return url.toString();
}

const answerSchema = z.array(
  z.object({
    lat: z.coerce.number(),
    lon: z.coerce.number(),
    name: z.optional(z.string()),
    display_name: z.string(),
  }),
);

export interface AddressResult {
  name: string;
  /** The rest of the address, which tells same-named streets apart. */
  detail: string;
  lat: number;
  lng: number;
}

/** Checks a geocoder's answer and keeps the results inside Bali; throws when the answer is not a list of places. */
export function parseAddressResults(answer: unknown): AddressResult[] {
  return answerSchema.parse(answer).flatMap((result) => {
    const point = locationSchema.safeParse({
      lat: result.lat,
      lng: result.lon,
    });
    if (!point.success) return [];
    const parts = result.display_name
      .split(", ")
      .filter((part) => part !== "Indonesia");
    const name = result.name || parts[0];
    return [
      {
        name,
        detail: parts.slice(parts[0] === name ? 1 : 0).join(", "),
        ...point.data,
      },
    ];
  });
}

/** Asks the geocoder from the visitor's browser, which sends the site as Referer the way Nominatim's usage policy asks. */
export async function searchAddress(
  base: string,
  query: string,
  locale: string,
): Promise<AddressResult[]> {
  const response = await fetch(addressSearchUrl(base, query, locale));
  if (!response.ok) throw new Error(`Geocoder answered ${response.status}`);
  return parseAddressResults(await response.json());
}
