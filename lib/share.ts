import { track } from "./analytics-events";

/** The address people open from a shared message: the place's page in the sharer's language. */
export const placeUrl = (origin: string, locale: string, placeId: string) =>
  `${origin}/${locale}/places/${placeId}`;

/** Opens WhatsApp's own share screen with the message filled in, on the phone app or WhatsApp Web. */
export const whatsappUrl = (message: string) =>
  `https://wa.me/?text=${encodeURIComponent(message)}`;

/** Shares a place's link with the phone's share sheet, or copies it where there is none. */
export async function sharePlace(
  place: { id: string; name: string },
  locale: string,
): Promise<"shared" | "copied" | "failed"> {
  track("share_tapped", { place_id: place.id, channel: "share_sheet" });
  const url = placeUrl(window.location.origin, locale, place.id);
  if (navigator.share) {
    try {
      await navigator.share({ title: place.name, url });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "shared";
      }
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "failed";
  }
}
