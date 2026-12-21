import { track } from "./analytics-events";

/** The address people open from a shared message: the place's page in the sharer's language, tagged as a share. */
export const placeUrl = (origin: string, locale: string, slug: string) =>
  `${origin}/${locale}/places/${slug}?utm_source=share`;

/** Opens WhatsApp's own share screen with the message filled in, on the phone app or WhatsApp Web. */
export const whatsappUrl = (message: string) =>
  `https://wa.me/?text=${encodeURIComponent(message)}`;

/** Shares a place's link with the phone's share sheet, or copies it where there is none. */
export async function sharePlace(
  place: { id: string; slug: string; name: string; area: string },
  locale: string,
): Promise<"shared" | "copied" | "failed"> {
  const url = placeUrl(window.location.origin, locale, place.slug);
  const props = { place_id: place.id, area: place.area };
  if (navigator.share) {
    track("share_tapped", { ...props, method: "share_sheet" });
    try {
      await navigator.share({ title: place.name, url });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "shared";
      }
    }
  } else {
    track("share_tapped", { ...props, method: "copy" });
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
