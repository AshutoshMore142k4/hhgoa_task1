import { ImageResponse } from "next/og";

export const alt = "HH Goa 2026 — Builder ID Studio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GREEN = "#06571E";
const CREAM = "#F9E4C1";
const GOLD = "#FBB802";
const PINK = "#CE0E4D";

// Satori has no Imbue/Victor Mono loaded and only supports flexbox plus a CSS subset —
// heavy sizing and wide letter-spacing carry the brand voice instead of a font fetch
// that could crash the route.
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: GREEN,
          border: `16px solid ${GOLD}`,
          padding: 64,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 24, letterSpacing: 8, color: GOLD }}>HACKER HOUSE GOA</div>
          <div style={{ fontSize: 24, letterSpacing: 8, color: GOLD }}>2026</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              background: PINK,
              color: GOLD,
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: 6,
              padding: "10px 22px",
              marginBottom: 24,
            }}
          >
            #FRAMEINGOA
          </div>
          <div style={{ fontSize: 104, fontWeight: 700, color: CREAM, lineHeight: 1.02 }}>
            Builder ID Studio
          </div>
          <div style={{ fontSize: 38, color: GOLD, marginTop: 16 }}>
            Upload a photo. Get a verifiable HH Goa Builder ID.
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 24, letterSpacing: 6, color: CREAM }}>LESS NOISE. MORE SIGNAL.</div>
          <div style={{ fontSize: 24, letterSpacing: 6, color: GOLD }}>GOA, INDIA · 28–31 OCT 2026</div>
        </div>
      </div>
    ),
    size
  );
}
