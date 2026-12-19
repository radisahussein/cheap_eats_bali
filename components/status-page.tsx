import type { ReactNode } from "react";

/** The shared layout for not-found, forbidden and error pages. */
export function StatusPage({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children: ReactNode;
}) {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-[640px] px-4 pt-16 pb-16 lg:px-8"
    >
      <h1 className="text-xl font-semibold tracking-[-0.005em]">{title}</h1>
      <p className="mt-3 text-base text-muted">{body}</p>
      <div className="mt-8 flex flex-wrap gap-3">{children}</div>
    </main>
  );
}
