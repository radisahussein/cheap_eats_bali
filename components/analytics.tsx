"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { recordPath, startAnalytics } from "@/lib/analytics-events";

/** Starts PostHog only when a project key is configured; otherwise nothing loads. */
export function Analytics({
  apiKey,
  apiHost,
  context,
}: {
  apiKey: string | undefined;
  apiHost: string;
  /** Sent with every event: the visitor's coarse region and the site-test versions they see. */
  context: Record<string, string>;
}) {
  const serialized = JSON.stringify(context);
  const pathname = usePathname();
  useEffect(() => recordPath(pathname), [pathname]);
  useEffect(() => {
    if (apiKey) startAnalytics(apiKey, apiHost, JSON.parse(serialized));
  }, [apiKey, apiHost, serialized]);
  return null;
}
