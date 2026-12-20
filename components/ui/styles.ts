// Shared class lists for the design direction's button kinds, so server and client components match.
const button =
  "pressable inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md px-4 text-base font-semibold lg:h-11 disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0";

export const buttonStyles = {
  primary: `${button} bg-brand text-on-brand not-disabled:hover:bg-brand-hover`,
  secondary: `${button} border-[1.5px] border-line-strong text-brand-text not-disabled:hover:bg-brand-tint`,
  danger: `${button} border-[1.5px] border-danger text-danger not-disabled:hover:bg-danger-tint`,
  onBand: `${button} bg-on-band text-on-band-button-text`,
} as const;

/** The small centred dialog behind a Report or Delete button. */
export const dialogStyles = {
  overlay:
    "fixed inset-0 z-[1300] bg-black/40 data-[state=open]:animate-[fade-in_var(--dur-base)_var(--ease-out)] data-[state=closed]:animate-[fade-out_var(--dur-fast)_var(--ease-out)_forwards]",
  panel:
    "fixed top-1/2 left-1/2 z-[1300] max-h-[90dvh] w-[calc(100%-32px)] max-w-[440px] -translate-1/2 overflow-y-auto rounded-lg border border-raised-border bg-surface-raised p-5 shadow-2 data-[state=open]:animate-[pop-in_var(--dur-base)_var(--ease-out)] data-[state=closed]:animate-[pop-out_var(--dur-fast)_var(--ease-out)_forwards]",
} as const;
