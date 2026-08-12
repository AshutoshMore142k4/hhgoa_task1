import { ImageResponse } from "next/og";
import { verify } from "@/lib/token";

export const alt = "Hacker House Goa 2026 — Builder ID";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GREEN = "#06571E";
const CREAM = "#F9E4C1";
const GOLD = "#FBB802";
const PINK = "#CE0E4D";

// Satori only supports flexbox and a CSS subset, and has no Imbue/Victor Mono loaded —
// default sans with heavy sizing renders reliably, which beats a clever font fetch that
// can crash the route. Letter-spacing + uppercase carry the brand voice instead.
const label = (letterSpacing = 6) => ({
  fontSize: 24,
  letterSpacing,
  color: GOLD,
});

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const secret = process.env.HHGOA_SIGNING_SECRET;
  // Same three outcomes as the page: a missing secret must stay neutral, but a token that
  // actually fails its signature has to say so — otherwise a forged link previews in chat
  // as an official-looking HH Goa card and the preview alone lends it credibility.
  const result = secret ? verify(token, secret) : null;
  const data = result?.valid ? result.data : null;
  const forged = result !== null && !result.valid;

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
          border: `16px solid ${forged ? PINK : GOLD}`,
          padding: 64,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={label(8)}>HACKER HOUSE GOA</div>
          <div style={label(8)}>2026</div>
        </div>

        {data ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                background: CREAM,
                color: GREEN,
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: 6,
                padding: "10px 22px",
                marginBottom: 24,
              }}
            >
              VERIFIED BUILDER
            </div>
            <div
              style={{
                fontSize: data.name.length > 22 ? 76 : 104,
                fontWeight: 700,
                color: CREAM,
                lineHeight: 1.05,
              }}
            >
              {data.name}
            </div>
            {/* One text child, not three — Satori demands display:flex on any multi-child node. */}
            <div style={{ fontSize: 40, color: GOLD, marginTop: 16 }}>
              {`${data.title} · ${data.role}`}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {forged && (
              <div
                style={{
                  display: "flex",
                  alignSelf: "flex-start",
                  background: PINK,
                  color: CREAM,
                  fontSize: 24,
                  fontWeight: 700,
                  letterSpacing: 6,
                  padding: "10px 22px",
                  marginBottom: 24,
                }}
              >
                NOT VERIFIED
              </div>
            )}
            <div style={{ fontSize: 96, fontWeight: 700, color: CREAM, lineHeight: 1.05 }}>
              {forged ? "Not verified" : "Builder ID"}
            </div>
            <div style={{ fontSize: 40, color: GOLD, marginTop: 16 }}>
              {forged ? "Not issued by Hacker House Goa" : "Hacker House Goa 2026"}
            </div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ ...label(6), color: CREAM }}>
            {data ? data.builderId : "LESS NOISE. MORE SIGNAL."}
          </div>
          <div style={label(6)}>GOA, INDIA · 28–31 OCT 2026</div>
        </div>
      </div>
    ),
    size,
  );
}
