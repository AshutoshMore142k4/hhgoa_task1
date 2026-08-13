import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { verify, type CardData } from "@/lib/token";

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

function renderPrimary(data: CardData | null, forged: boolean): ImageResponse {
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
              {`${data.team} · ${data.role}`}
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
    size
  );
}

// Deliberately minimal — no dynamic text, no conditional branches — so this is a genuinely
// different code path from renderPrimary. It exists to survive a satori-level failure that's
// specific to some piece of *content* (e.g. a name whose glyphs break text shaping), which a
// second attempt at the exact same JSX would not.
function renderMinimal(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: GREEN,
          border: `16px solid ${GOLD}`,
        }}
      >
        <div style={{ fontSize: 56, fontWeight: 700, color: CREAM, letterSpacing: 4 }}>
          HACKER HOUSE GOA 2026
        </div>
      </div>
    ),
    size
  );
}

// `new ImageResponse(...)` never throws synchronously — reading Next's own wrapper
// (node_modules/next/dist/server/og/image-response.js), the actual satori/sharp render runs
// inside a ReadableStream's start() callback, which executes asynchronously AFTER the
// constructor has already returned a Response. A rasterisation failure therefore surfaces
// later as Next's own internal "failed to pipe response" — by which point this route handler
// has already returned and there's nothing left here to catch it. Reading the stream to
// completion ourselves, inside our own try/catch, is what makes the error catchable at all.
async function toBuffer(response: Response): Promise<Buffer> {
  const reader = response.body!.getReader();
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  return Buffer.concat(chunks);
}

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const secret = process.env.HHGOA_SIGNING_SECRET;
  // Same three outcomes as the page: a missing secret must stay neutral, but a token that
  // actually fails its signature has to say so — otherwise a forged link previews in chat
  // as an official-looking HH Goa card and the preview alone lends it credibility.
  const result = secret ? verify(token, secret) : null;
  const data = result?.valid ? result.data : null;
  const forged = result !== null && !result.valid;

  const headers = { "content-type": contentType };

  try {
    return new Response(new Uint8Array(await toBuffer(renderPrimary(data, forged))), { headers });
  } catch (e) {
    console.error("opengraph-image: primary render failed", e);
  }

  try {
    return new Response(new Uint8Array(await toBuffer(renderMinimal())), { headers });
  } catch (e) {
    console.error("opengraph-image: minimal render also failed", e);
  }

  // Both ImageResponse attempts failed — a rasterisation-level problem common to both, not
  // something specific to this card's content. Serve a pre-baked static PNG (generated by
  // tools/prep-assets.mjs) so the route still returns a real image and 200, never a 500 on
  // a route that crawlers and link-unfurlers hit directly.
  const fallback = await readFile(path.join(process.cwd(), "public", "brand", "og-fallback.png"));
  return new Response(new Uint8Array(fallback), { headers: { "content-type": "image/png" } });
}
