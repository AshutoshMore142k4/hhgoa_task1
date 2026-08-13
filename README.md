# HH Goa 2026 — Builder ID Studio

Upload a photo, get a branded **Hacker House Goa 2026** Builder ID with a QR code anyone
can verify. No login, no signup, nothing leaves your browser except a ~40-byte signing request.

Built for the [hhgoa.com](https://hhgoa.com) "Frame / ID Card Generator" task. `#FrameInGoa`

Two independently deployed apps:

| Folder | What it is | Vercel root directory |
|---|---|---|
| `studio/` | The generator — upload, crop, effects, download, share | `studio` |
| `verify/` | The verifier — scan a QR or paste a link to check a card | `verify` |

---

## What it makes

**Builder ID card (front)** — your artwork from `assets/id card rename.png`, with the photo
composited into the arch and name, team, stack/role, Builder ID, a live QR and a real
Code128 barcode drawn on top. The illustration is never redrawn, only overlaid.

**Builder ID card (back)** — generated: logo, holder name, team band, large QR with
SCAN TO VERIFY, and the Builder ID.

**PFP frame** — 1024×1024 profile picture. The photo fills the square and all branding sits in
a ring inside the circle, because X masks profile pictures to a circle and anything outside it
would be cropped away.

Four photo effects: **Normal · Pop · Pixel · Duotone** (duotone maps the photo to the card's
own green and cream, so it reads as printed into the artwork).

---

## Running it locally

Both apps need the **same** `HHGOA_SIGNING_SECRET` — studio signs cards, verify validates them.
A mismatch makes every genuine card read "Not verified".

```bash
cp studio/.env.example studio/.env.local
cp verify/.env.example verify/.env.local
```

Generate a secret and paste the **same value** into both files:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Then, in two terminals:

```bash
npm --prefix studio run dev
```

```bash
npm --prefix verify run dev -- --port 3001
```

Studio runs on <http://localhost:3000>, verify on <http://localhost:3001>.

### Regenerating the brand assets

`studio/public/brand/` is generated from `assets/` and is committed, so you only need this
after changing the source artwork:

```bash
npm install && npm run prep-assets
```

It punches the card's arch window transparent (flood-fill + per-row span fill, then asserts the
resulting bounding box still matches the measured geometry) and keys the logo off its black
background. If the source art changes, the assertions fail loudly rather than producing a
silently misaligned card.

### Tests

```bash
npm --prefix studio test && npm --prefix verify test
```

---

## How verification works

There is **no database**. The QR encodes everything it needs, signed so it cannot be forged:

```
https://<verify-domain>/v/<payload>.<sig>

payload = base64url("roleCode|YYYYMMDD|team|name")
sig     = base64url(HMAC-SHA256(payload, HHGOA_SIGNING_SECRET)).slice(0, 12)
```

`builderId` is **not** in the payload — it's a pure function of name + role, so the verifier
re-derives it. `team` **is** in the payload: it's free-text the holder chose, so unlike
`builderId` there's nothing to derive it from. It's capped at `TEAM_MAX` (24 chars) specifically
to keep the QR at version 8 rather than climbing further — at the size the artwork's QR box
allows, that's the difference between ~5.7 px per module and something below the practical floor
for scanning off a screen, especially after X downscales a shared image.
`studio/lib/token.test.ts` fails the build if the payload ever grows enough to push the QR
density back down.

The issue date is assigned server-side; a client-supplied date would be unsigned input a holder
could backdate.

Because both apps derive those fields from their own copy of `lib/builderId.ts`, the two copies
must stay identical. Both test suites pin the same golden vectors so drift fails independently.

### Three outcomes, not two

The verifier distinguishes **verified**, **not verified**, and **verification unavailable**
(missing signing key). Collapsing the third into "not verified" would accuse a legitimate card
of being forged because of a server misconfiguration.

---

## Deploying to Vercel

Create **two** projects from this repo:

| | studio | verify |
|---|---|---|
| Root Directory | `studio` | `verify` |
| `HHGOA_SIGNING_SECRET` | required, identical | required, identical |
| `VERIFY_BASE_URL` | the verify app's URL | — |
| `SITE_URL` | — | the verify app's URL |

`SITE_URL` sets `metadataBase`. Without it, on any non-Vercel host the generated `og:image`
resolves against `http://localhost:3000` and every shared verify link previews broken.

Deploy verify first so you know its URL, then set `VERIFY_BASE_URL` on studio. Without it set,
`/api/sign` returns `409` rather than mint a card whose QR points at localhost — the studio UI
surfaces this as a banner and disables Download/Share until it's fixed.

`VERIFY_BASE_URL` is read at **request time**, so changing it on Vercel and letting the
function cold-start again is enough — no rebuild required. (Confusingly, the *legacy*
`NEXT_PUBLIC_VERIFY_BASE_URL` name is still accepted as a fallback, but Next inlines every
`NEXT_PUBLIC_` variable into the server bundle at build time — editing that specific one does
require a full rebuild to take effect. This is exactly the bug that shipped `localhost:3001`
QRs on the first deploy: the value was frozen into the bundle and setting it afterward silently
did nothing.)

---

## Notes on the build

- **Canvas 2D, not `html2canvas`** — cards render in tens of milliseconds. Everything draws in
  the artwork's native 1024×1536 space and the canvas is scaled 2× at export.
- **HEIC** is handled by `heic-to`, dynamically imported only when an iPhone photo actually
  appears, so it never touches the main bundle.
- **`serverExternalPackages: ["sharp"]`** is required in both apps. Bundled, sharp resolves to a
  build without librsvg, and `@vercel/og` — which rasterises satori's SVG through sharp whenever
  it can import it — then fails every OG image with `Input buffer contains unsupported image format`.
- **Animation is CSS + IntersectionObserver only.** No GSAP, no Framer Motion, no Lenis.
  `prefers-reduced-motion` is honoured throughout.
- The photo crop biases upward rather than centring, because faces sit above the midline in
  most portraits and centring slices the top of people's heads off.

### Known limitation

A shared *link's* preview cannot contain the user's photo — there is no storage to host it. The
share button therefore attaches the **real PNG** directly (native share sheet on mobile;
download-then-attach on desktop, since X's web intent has no image parameter), and the verify
link carries a branded `next/og` card with the holder's name, team and Builder ID.
Adding photo-in-preview would need object storage — roughly 20 lines against Vercel Blob.
