"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { type ComponentProps, useEffect, useRef, useState } from "react";

const blank = <div className="size-full bg-bg" />;

const MiniMapCanvas = dynamic(() => import("./mini-map-canvas"), {
  ssr: false,
  loading: () => blank,
});

/** The place's spot on a small map that is not interactive, at the height the caller sets. */
export function MiniMap({
  className,
  label,
  ...props
}: ComponentProps<typeof MiniMapCanvas> & {
  className: string;
  /** What a screen reader hears; the default describes one place. */
  label?: string;
}) {
  const t = useTranslations("map");
  const ref = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  // Leaflet and the tiles cost a phone about 100 KB, so they load only when the map is about to scroll into view.
  useEffect(() => {
    const figure = ref.current;
    if (!figure) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "200px" },
    );
    observer.observe(figure);
    return () => observer.disconnect();
  }, []);
  return (
    // A figure, not an img: the map keeps its attribution link, which an img would hide from screen readers.
    <figure
      ref={ref}
      aria-label={label ?? t("miniMap")}
      className={`overflow-hidden rounded-lg border border-line ${className}`}
    >
      {near ? <MiniMapCanvas {...props} /> : blank}
    </figure>
  );
}
