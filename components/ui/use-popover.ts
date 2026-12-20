"use client";

import { type MouseEvent, useEffect, useRef, useState } from "react";

/**
 * A button's panel as a disclosure, not an ARIA menu: Escape closes it and returns focus to the button, and a
 * press outside closes it. Opening and closing from the keyboard are never animated.
 */
export function usePopover() {
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setInstant(true);
      setOpen(false);
      trigger.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) {
        setInstant(false);
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  function toggle(event: MouseEvent) {
    // detail is 0 when Enter or Space pressed the button.
    setInstant(event.detail === 0);
    setOpen((value) => !value);
  }
  return {
    open,
    instant,
    wrapper,
    trigger,
    toggle,
    close: () => setOpen(false),
  };
}
