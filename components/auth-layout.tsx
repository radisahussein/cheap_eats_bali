import type { ReactNode } from "react";

/**
 * Sign-in and sign-up: the tarp band runs down from the top band (a split on desktop),
 * and the form card overlaps its edge. On phones the band is only as tall as its line, so the accounts start in view.
 */
export function AuthLayout({
  headline,
  pitch,
  children,
}: {
  headline: string;
  pitch: string;
  children: ReactNode;
}) {
  return (
    <main id="main" className="flex flex-1 flex-col lg:grid lg:grid-cols-2">
      <section className="band flex flex-col bg-band px-4 pt-8 pb-14 text-on-band lg:justify-center lg:px-16 lg:pt-0 lg:pb-16">
        <h1 className="max-w-[16ch] font-display text-display-lg font-bold tracking-[0.01em] uppercase max-lg:sr-only">
          {headline}
        </h1>
        <p className="max-w-[34ch] text-md text-on-band-muted lg:mt-6 lg:text-lg">
          {pitch}
        </p>
      </section>
      <div className="-mt-8 px-4 pb-16 lg:mt-0 lg:flex lg:items-center lg:justify-center lg:px-16 lg:py-16">
        <div className="mx-auto w-full max-w-[400px]">{children}</div>
      </div>
    </main>
  );
}

/** The card the demo picker and the not-configured notice sit in. */
export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-raised-border bg-surface-raised p-5 shadow-2 lg:p-6">
      {children}
    </div>
  );
}
