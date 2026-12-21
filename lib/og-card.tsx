import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

/** The link-preview card: the tarp-blue of the site's top band, the place or site name large, and one line under it. */
export function ogCard({ title, line }: { title: string; line: string }) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#2456C4",
        color: "#ffffff",
        padding: 72,
      }}
    >
      <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: 1 }}>
        CHEAP EATS BALI
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 88, fontWeight: 700, lineHeight: 1.05 }}>
          {title.length > 48 ? `${title.slice(0, 47)}…` : title}
        </div>
        <div style={{ fontSize: 40, opacity: 0.9 }}>{line}</div>
      </div>
    </div>,
    OG_SIZE,
  );
}
