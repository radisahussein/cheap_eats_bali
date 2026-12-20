/** Read when a move starts, so a change in the system setting applies to the next one. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
