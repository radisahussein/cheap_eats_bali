"use client";

import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type UIEvent,
  useRef,
} from "react";
import { prefersReducedMotion } from "./motion";

/** A release faster than this, in pixels per millisecond, is a flick that snaps in its direction. */
export const FLICK_SPEED = 0.11;
// Movement below this is a tap, so the handle's own button still gets its click.
const TAP_SLOP = 6;
// Past either end the sheet follows the finger at this fraction, so the edge feels soft.
const EDGE_DAMPING = 0.3;
export const PHONE_LAYOUT = "(width < 64rem)";
// At the top of a list a swipe down drags its sheet; sideways pans and pinch zoom stay the browser's.
const TOP_TOUCH = "pan-x pan-down pinch-zoom";
// The snap back runs beside the sheet's CSS translate change, so it keeps --dur-sheet-in and --ease-drawer.
const SNAP = { duration: 320, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };

interface DragRelease {
  /** Where the sheet's top was dragged to, in pixels below its resting top. */
  offset: number;
  /** Positive when moving down. */
  velocity: number;
  height: number;
}

interface DragState {
  startY: number;
  /** The sheet's CSS translate when the drag began. */
  snap: number;
  /** Where the sheet's top was when the drag began, the drag's own offset included. */
  base: number;
  offset: number;
  lastY: number;
  lastTime: number;
  velocity: number;
  moved: boolean;
}

function startDrag(
  element: HTMLElement,
  current: number,
  event: ReactPointerEvent,
): DragState {
  // The computed translate can be a calc() mid-transition, so the resting offset comes from layout;
  // offsetTop ignores translate and transform.
  const parent = element.offsetParent?.getBoundingClientRect().top ?? 0;
  const snap =
    element.getBoundingClientRect().top - parent - element.offsetTop - current;
  const base = snap + current;
  return {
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

/** The drag after the pointer moves: past either end the sheet follows at EDGE_DAMPING. */
function followDrag(
  state: DragState,
  event: ReactPointerEvent,
  max: number,
): DragState {
  const raw = state.base + event.clientY - state.startY;
  const offset =
    raw < 0
      ? raw * EDGE_DAMPING
      : raw > max
        ? max + (raw - max) * EDGE_DAMPING
        : raw;
  const elapsed = event.timeStamp - state.lastTime;
  return {
    ...state,
    moved: true,
    offset,
    velocity:
      elapsed > 0 ? (event.clientY - state.lastY) / elapsed : state.velocity,
    lastY: event.clientY,
    lastTime: event.timeStamp,
  };
}

/** The drag's own offset on the sheet; read from the computed transform, it catches a snap back mid-way. */
const dragOffset = (element: HTMLElement) =>
  new DOMMatrixReadOnly(getComputedStyle(element).transform).m42;

// A transform, apart from the translate property that holds the snap point, so the two add up.
const moveBy = (element: HTMLElement, offset: number) => {
  element.style.transform = offset ? `translateY(${offset}px)` : "";
};

/** A drag that started on a button must not also press it: the click after a drag is swallowed. */
function useClickGuard() {
  const dragged = useRef(false);
  return {
    arm: () => {
      dragged.current = true;
    },
    onClickCapture: (event: ReactMouseEvent) => {
      if (!dragged.current) return;
      dragged.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };
}

/**
 * Drags a phone sheet by its handle, or by its content while scrolled to the top.
 * The sheet's CSS translate holds its snap point and the drag moves it by a transform on top.
 * On release the caller picks the next snap point, the CSS transition moves the translate
 * there and the transform eases back to zero alongside it.
 */
export function useSheetDrag<T extends HTMLElement>(
  maxOffset: (height: number) => number,
  onRelease: (release: DragRelease) => void,
) {
  const sheet = useRef<T>(null);
  const snapBack = useRef<Animation>(null);
  const drag = useRef<DragState | null>(null);
  const guard = useClickGuard();

  function onPointerDown(event: ReactPointerEvent) {
    const element = sheet.current;
    if (!element || event.button !== 0) return;
    if (!window.matchMedia(PHONE_LAYOUT).matches) return;
    const current = dragOffset(element);
    snapBack.current?.cancel();
    moveBy(element, current);
    drag.current = startDrag(element, current, event);
  }

  function onPointerMove(event: ReactPointerEvent) {
    const state = drag.current;
    const element = sheet.current;
    if (!state || !element) return;
    if (!state.moved && Math.abs(event.clientY - state.startY) < TAP_SLOP)
      return;
    if (!state.moved) event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = followDrag(state, event, maxOffset(element.offsetHeight));
    moveBy(element, drag.current.offset - state.snap);
  }

  function onPointerUp() {
    const state = drag.current;
    const element = sheet.current;
    drag.current = null;
    if (!state?.moved || !element) return;
    guard.arm();
    const { offset, velocity } = state;
    onRelease({ offset, velocity, height: element.offsetHeight });
    moveBy(element, 0);
    if (prefersReducedMotion()) return;
    snapBack.current = element.animate(
      { transform: [`translateY(${offset - state.snap}px)`, "none"] },
      SNAP,
    );
  }

  const handle = {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: onPointerUp,
    onClickCapture: guard.onClickCapture,
  };
  return { sheet, handle, content: fromContentTop(handle) };
}

/**
 * The same drag from a sheet's scrolling content, but only from its top. There touch-action lets
 * the browser take a swipe up, which scrolls, and leaves a swipe down to the drag.
 */
function fromContentTop(handle: {
  onPointerDown: (event: ReactPointerEvent) => void;
}) {
  return {
    ...handle,
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if (event.currentTarget.scrollTop <= 0) handle.onPointerDown(event);
    },
    onScroll: (event: UIEvent<HTMLElement>) => {
      event.currentTarget.style.touchAction =
        event.currentTarget.scrollTop > 0 ? "" : TOP_TOUCH;
    },
    style: { touchAction: TOP_TOUCH },
  };
}
