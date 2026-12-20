"use client";

import { type TransitionEvent, useCallback, useState } from "react";

/**
 * Keeps the last value on screen while its exit transition runs. `leaving` is true from the
 * moment the value goes away until `done` is called, usually by `onTransitionEnd` once the leaving
 * element's own opacity transition ends.
 */
export function useExit<T>(value: T | null) {
  const [shown, setShown] = useState(value);
  if (value !== null && value !== shown) setShown(value);
  const done = useCallback(() => setShown(null), []);
  const leaving = value === null && shown !== null;
  const onTransitionEnd = (event: TransitionEvent) => {
    if (
      leaving &&
      event.target === event.currentTarget &&
      event.propertyName === "opacity"
    )
      done();
  };
  return { shown, leaving, done, onTransitionEnd };
}
