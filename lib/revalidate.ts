import { revalidatePath } from "next/cache";
import { LOCALES } from "./constants";

/** Refreshes a page in every language: each has its own address, so one revalidatePath would leave the other stale. */
export function revalidateLocalized(path: string, type?: "page") {
  for (const locale of LOCALES) {
    revalidatePath(path === "/" ? `/${locale}` : `/${locale}${path}`, type);
  }
}
