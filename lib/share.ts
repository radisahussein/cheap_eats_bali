/** Shares a place's link with the phone's share sheet, or copies it where there is none. */
export async function sharePlace(place: {
  id: string;
  name: string;
}): Promise<"shared" | "copied" | "failed"> {
  const url = `${window.location.origin}/places/${place.id}`;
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
