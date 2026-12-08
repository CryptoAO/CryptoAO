// Shared frame for the per-page link-preview images (opengraph-image.tsx
// under /providers/[id] and /jobs/[id]). A shared link in a Facebook group
// or Messenger thread is the first thing most people will ever see of the
// product; a real card with a name, a price and a city earns the tap that a
// generic logo does not.
//
// Satori (the renderer behind ImageResponse) supports flexbox only, and
// every element with more than one child needs display:flex. No emoji: they
// would be fetched from a CDN at render time.

import type { ReactNode } from "react";

export const OG_SIZE = { width: 1200, height: 630 };

const BRAND_700 = "#0f766e";
const BRAND_900 = "#134e4a";
const SUN_400 = "#fbbf24";

export function OgFrame({ eyebrow, children, footer }: { eyebrow: string; children: ReactNode; footer: string }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "56px 64px",
        background: `linear-gradient(135deg, ${BRAND_700}, ${BRAND_900})`,
        color: "white",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 64,
            height: 64,
            borderRadius: 16,
            background: "white",
            color: BRAND_700,
            fontSize: 30,
            fontWeight: 700,
          }}
        >
          HG
        </div>
        <div style={{ display: "flex", fontSize: 30, fontWeight: 700 }}>HanapGawa</div>
        <div style={{ display: "flex", marginLeft: "auto", fontSize: 26, color: "#ccfbf1" }}>{eyebrow}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>{children}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, color: "#ccfbf1" }}>
        <div style={{ display: "flex", width: 14, height: 14, borderRadius: 7, background: SUN_400 }} />
        {footer}
      </div>
    </div>
  );
}

/**
 * The price in the card, as "PHP 1,200". Spelled out because the renderer's
 * bundled font is not guaranteed to carry ₱, and a missing-glyph box in a
 * price is worse than three letters everyone reads.
 */
export function ogPesos(cents: number): string {
  return `PHP ${Math.round(cents / 100).toLocaleString("en-PH")}`;
}
