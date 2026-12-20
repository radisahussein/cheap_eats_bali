// Shared class lists for the design direction's button kinds, so server and client components match.
const button =
  "pressable inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-md px-4 text-base font-semibold lg:h-11 [&_svg]:size-5 [&_svg]:shrink-0";

export const buttonStyles = {
  primary: `${button} bg-brand text-on-brand hover:bg-brand-hover`,
  secondary: `${button} border-[1.5px] border-line-strong text-brand-text hover:bg-brand-tint`,
  danger: `${button} border-[1.5px] border-danger text-danger hover:bg-danger-tint`,
  onBand: `${button} bg-on-band text-on-band-button-text`,
} as const;
