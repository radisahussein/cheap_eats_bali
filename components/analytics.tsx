"use client";

import { useEffect } from "react";

/** Starts PostHog only when a project key is configured; otherwise nothing loads. */
export function Analytics({
  apiKey,
  apiHost,
}: {
  apiKey: string | undefined;
  apiHost: string;
}) {
  useEffect(() => {
    if (!apiKey) return;
    import("posthog-js").then(({ default: posthog }) => {
      posthog.init(apiKey, { api_host: apiHost, defaults: "2026-05-30" });
    });
  }, [apiKey, apiHost]);
  return null;
}
