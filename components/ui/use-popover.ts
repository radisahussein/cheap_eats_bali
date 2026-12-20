"use client";

import {
  type MouseEvent,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const never = () => () => {};

/**
 * A button's panel as a disclosure, not an ARIA menu: Escape closes it and returns focus to the button, and a
 * press outside closes it. Opening and closing from the keyboard are never animated. Its button is disabled until
 * `ready`.
 */
export function usePopover() {
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  // False in the server's HTML and true once React runs here; a press before then would be lost, so the button waits.
  const ready = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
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
    ready,
    wrapper,
    trigger,
    toggle,
    close: () => setOpen(false),
  };
}
