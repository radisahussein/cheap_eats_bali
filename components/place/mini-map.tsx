"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";

const MiniMapCanvas = dynamic(() => import("./mini-map-canvas"), {
  ssr: false,
  loading: () => <div className="size-full bg-bg" />,
});

/** The place's spot on a small map that is not interactive, at the height the caller sets. */
export function MiniMap({
  className,
  ...props
}: ComponentProps<typeof MiniMapCanvas> & { className: string }) {
  const t = useTranslations("map");
  return (
    <div
      role="img"
      aria-label={t("miniMap")}
      className={`overflow-hidden rounded-lg border border-line ${className}`}
    >
      <MiniMapCanvas {...props} />
    </div>
  );
}
