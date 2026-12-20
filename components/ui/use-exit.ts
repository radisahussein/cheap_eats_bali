"use client";

import { useCallback, useState } from "react";

/**
 * Keeps the last value on screen while its exit transition runs. `leaving` is true from the
 * moment the value goes away until `done` is called, usually from the exit's transitionend.
 */
export function useExit<T>(value: T | null) {
  const [shown, setShown] = useState(value);
  if (value !== null && value !== shown) setShown(value);
  const done = useCallback(() => setShown(null), []);
  return { shown, leaving: value === null && shown !== null, done };
}
