"use client";

import { type RefObject, useEffect } from "react";

/** Reports an element's height as it changes, so the map can keep pins and controls above it. */
export function useReportHeight(
  ref: RefObject<HTMLElement | null>,
  onResize: ((height: number) => void) | undefined,
) {
  useEffect(() => {
    const element = ref.current;
    if (!element || !onResize) return;
    const observer = new ResizeObserver(() => onResize(element.offsetHeight));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, onResize]);
}
