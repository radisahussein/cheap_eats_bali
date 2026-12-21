import { notFound } from "next/navigation";

/** Any address under /en or /id that no page owns shows the not-found page with its 404. */
export default function CatchAll() {
  notFound();
}
