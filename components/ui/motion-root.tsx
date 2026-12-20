"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** Motion leaves out movement for people whose system asks for reduced motion. */
export function MotionRoot({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
