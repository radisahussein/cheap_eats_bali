"use client";

import { animate, useMotionValue, useReducedMotion } from "motion/react";
import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  useRef,
} from "react";

/** A release faster than this, in pixels per millisecond, is a flick that snaps in its direction. */
export const FLICK_SPEED = 0.11;
// Movement below this is a tap, so the handle's own button still gets its click.
const TAP_SLOP = 6;
// Past either end the sheet follows the finger at this fraction, so the edge feels soft.
const EDGE_DAMPING = 0.3;
export const PHONE_LAYOUT = "(width < 64rem)";
// The snap back runs beside the sheet's CSS translate change, so it keeps --dur-sheet-in and --ease-drawer.
const SNAP = { duration: 0.32, ease: [0.32, 0.72, 0, 1] } as const;

export interface DragRelease {
  /** Where the sheet's top was dragged to, in pixels below its resting top. */
  offset: number;
  /** Positive when moving down. */
  velocity: number;
  height: number;
}

/**
 * Drags a phone sheet by its handle. The sheet's CSS translate holds its snap point and the drag
 * moves it by the Motion value `y` on top. On release the caller picks the next snap point, the CSS
 * transition moves the translate there and `y` eases back to zero alongside it.
 */
export function useSheetDrag<T extends HTMLElement>(
  maxOffset: (height: number) => number,
  onRelease: (release: DragRelease) => void,
) {
  const sheet = useRef<T>(null);
  const y = useMotionValue(0);
  const reduced = useReducedMotion();
  const drag = useRef<{
    startY: number;
    snap: number;
    base: number;
    offset: number;
    lastY: number;
    lastTime: number;
    velocity: number;
    moved: boolean;
  } | null>(null);
  const dragged = useRef(false);

  function onPointerDown(event: ReactPointerEvent) {
    const element = sheet.current;
    if (!element || event.button !== 0) return;
    if (!window.matchMedia(PHONE_LAYOUT).matches) return;
    y.stop();
    // Computed translate reads "<x> <y>", or "none" at rest.
    const snap =
      Number.parseFloat(getComputedStyle(element).translate.split(" ")[1]) || 0;
    const base = snap + y.get();
    drag.current = {
      startY: event.clientY,
      snap,
      base,
      offset: base,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      velocity: 0,
      moved: false,
    };
  }

  function onPointerMove(event: ReactPointerEvent) {
    const state = drag.current;
    const element = sheet.current;
    if (!state || !element) return;
    const delta = event.clientY - state.startY;
    if (!state.moved && Math.abs(delta) < TAP_SLOP) return;
    if (!state.moved) event.currentTarget.setPointerCapture(event.pointerId);
    state.moved = true;
    const max = maxOffset(element.offsetHeight);
    const raw = state.base + delta;
    state.offset =
      raw < 0
        ? raw * EDGE_DAMPING
        : raw > max
          ? max + (raw - max) * EDGE_DAMPING
          : raw;
    const elapsed = event.timeStamp - state.lastTime;
    if (elapsed > 0) state.velocity = (event.clientY - state.lastY) / elapsed;
    state.lastY = event.clientY;
    state.lastTime = event.timeStamp;
    y.set(state.offset - state.snap);
  }

  function onPointerUp() {
    const state = drag.current;
    const element = sheet.current;
    drag.current = null;
    if (!state?.moved || !element) return;
    dragged.current = true;
    onRelease({
      offset: state.offset,
      velocity: state.velocity,
      height: element.offsetHeight,
    });
    animate(y, 0, reduced ? { duration: 0 } : SNAP);
  }

  // A drag that started on a button must not also press it.
  function onClickCapture(event: ReactMouseEvent) {
    if (!dragged.current) return;
    dragged.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  return {
    sheet,
    y,
    handle: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
      onClickCapture,
    },
  };
}
