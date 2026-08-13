// One-time asset prep: punch the card's arch window transparent, key logos off black.
// Run: npm run prep-assets  (from repo root)
import { PNG } from "pngjs";
import { createReadStream, createWriteStream, copyFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url)) + "/..";
const ASSETS = path.join(ROOT, "assets");
const OUT = path.join(ROOT, "studio", "public", "brand");
const VERIFY_OUT = path.join(ROOT, "verify", "public", "brand");

function loadPNG(file) {
  return new Promise((resolve, reject) => {
    createReadStream(file)
      .pipe(new PNG())
      .on("parsed", function () {
        resolve(this);
      })
      .on("error", reject);
  });
}

function savePNG(png, file) {
  return new Promise((resolve, reject) => {
    png.pack().pipe(createWriteStream(file)).on("finish", resolve).on("error", reject);
  });
}

// 4-connected flood fill from a seed pixel, within a color tolerance. Returns a boolean mask.
function floodFillMask(png, seedX, seedY, tol) {
  const { width, height, data } = png;
  const mask = new Uint8Array(width * height);
  const seedI = (seedY * width + seedX) * 4;
  const sr = data[seedI], sg = data[seedI + 1], sb = data[seedI + 2];

  const matches = (i) => {
    const o = i * 4;
    return (
      Math.abs(data[o] - sr) <= tol &&
      Math.abs(data[o + 1] - sg) <= tol &&
      Math.abs(data[o + 2] - sb) <= tol
    );
  };

  const start = seedY * width + seedX;
  const stack = [start];
  mask[start] = 1;
  while (stack.length) {
    const i = stack.pop();
    const x = i % width;
    const y = (i / width) | 0;
    if (x > 0 && !mask[i - 1] && matches(i - 1)) { mask[i - 1] = 1; stack.push(i - 1); }
    if (x < width - 1 && !mask[i + 1] && matches(i + 1)) { mask[i + 1] = 1; stack.push(i + 1); }
    if (y > 0 && !mask[i - width] && matches(i - width)) { mask[i - width] = 1; stack.push(i - width); }
    if (y < height - 1 && !mask[i + width] && matches(i + width)) { mask[i + width] = 1; stack.push(i + width); }
  }
  return mask;
}

// The arch is convex per horizontal scanline (straight sides, rounded top), so filling
// each row from its min to max matched x erases paper-texture speckle inside the fill.
function spanFillRows(mask, width, height) {
  for (let y = 0; y < height; y++) {
    const rowStart = y * width;
    let minX = -1, maxX = -1;
    for (let x = 0; x < width; x++) {
      if (mask[rowStart + x]) {
        if (minX === -1) minX = x;
        maxX = x;
      }
    }
    if (minX !== -1) {
      for (let x = minX; x <= maxX; x++) mask[rowStart + x] = 1;
    }
  }
}

function maskBBox(mask, width, height) {
  let minX = width, minY = height, maxX = -1, maxY = -1, count = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mask[y * width + x]) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        count++;
      }
    }
  }
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, count };
}

async function punchArch() {
  const png = await loadPNG(path.join(ASSETS, "id card rename.png"));
  const mask = floodFillMask(png, 512, 650, 26);
  spanFillRows(mask, png.width, png.height);

  const bbox = maskBBox(mask, png.width, png.height);
  console.log(`arch mask bbox: x${bbox.x} y${bbox.y} w${bbox.w} h${bbox.h} (${bbox.count}px)`);

  // Known-good bbox from manual measurement (assets/id-card-rename.png, 1024x1536).
  // If this drifts, the source asset changed and ARCH in studio/lib/layout.js needs re-measuring.
  assert.ok(Math.abs(bbox.x - 329) <= 3, `arch x drifted: ${bbox.x}`);
  assert.ok(Math.abs(bbox.y - 412) <= 3, `arch y drifted: ${bbox.y}`);
  assert.ok(Math.abs(bbox.w - 361) <= 5, `arch w drifted: ${bbox.w}`);
  assert.ok(Math.abs(bbox.h - 529) <= 5, `arch h drifted: ${bbox.h}`);
  // The arch has a rounded top, so it never fills its full bounding rectangle (~91% is
  // correct here) — this just guards against a fill that barely ran or leaked wildly.
  assert.ok(bbox.count > 160_000 && bbox.count < 185_000, `mask pixel count off: ${bbox.count}`);

  for (let i = 0; i < mask.length; i++) {
    if (mask[i]) png.data[i * 4 + 3] = 0;
  }

  await savePNG(png, path.join(OUT, "template-front.png"));
  console.log("wrote studio/public/brand/template-front.png");
}

// Marks every mask pixel enclosed by the mask, by flooding the *complement* inward from the
// border of a region: anything the outside flood never reaches is a hole. Without this the
// yellow गोवा glyph — which is surrounded by pink, not connected to it — would be punched out.
function fillEnclosedHoles(mask, width, height, box) {
  const outside = new Uint8Array(width * height);
  const stack = [];
  const push = (x, y) => {
    if (x < box.x0 || x > box.x1 || y < box.y0 || y > box.y1) return;
    const i = y * width + x;
    if (outside[i] || mask[i]) return;
    outside[i] = 1;
    stack.push(i);
  };

  for (let x = box.x0; x <= box.x1; x++) {
    push(x, box.y0);
    push(x, box.y1);
  }
  for (let y = box.y0; y <= box.y1; y++) {
    push(box.x0, y);
    push(box.x1, y);
  }

  while (stack.length) {
    const i = stack.pop();
    const x = i % width;
    const y = (i / width) | 0;
    push(x - 1, y);
    push(x + 1, y);
    push(x, y - 1);
    push(x, y + 1);
  }

  let filled = 0;
  for (let y = box.y0; y <= box.y1; y++) {
    for (let x = box.x0; x <= box.x1; x++) {
      const i = y * width + x;
      if (!mask[i] && !outside[i]) {
        mask[i] = 1;
        filled++;
      }
    }
  }
  return filled;
}

// Lifts the pink गोवा badge out of the wide lockup so the hero can animate it independently.
// A rectangular crop won't do: the badge's right edge butts against the yellow "H" of HOUSE,
// so a crop drags in slivers of neighbouring letterforms. Flood-filling the pink body and then
// filling its enclosed holes gives the exact badge silhouette instead.
async function extractBadge() {
  const png = await loadPNG(path.join(ASSETS, "Screenshot 2026-08-12 162135.png"));
  const { width, height } = png;

  // Seed inside the badge's pink body (#FF0080), measured from the source.
  const mask = floodFillMask(png, 896, 258, 60);
  const pinkBox = maskBBox(mask, width, height);
  console.log(`badge pink bbox: x${pinkBox.x} y${pinkBox.y} w${pinkBox.w} h${pinkBox.h}`);

  // Search a little beyond the pink so the hole flood has a clear border to start from.
  const pad = 6;
  const holes = fillEnclosedHoles(mask, width, height, {
    x0: Math.max(0, pinkBox.x - pad),
    y0: Math.max(0, pinkBox.y - pad),
    x1: Math.min(width - 1, pinkBox.x + pinkBox.w + pad),
    y1: Math.min(height - 1, pinkBox.y + pinkBox.h + pad),
  });

  const bbox = maskBBox(mask, width, height);
  const coverage = bbox.count / (bbox.w * bbox.h);
  console.log(
    `badge mask bbox: x${bbox.x} y${bbox.y} w${bbox.w} h${bbox.h} ` +
      `(${bbox.count}px, ${(coverage * 100).toFixed(0)}% of box, ${holes}px of glyph recovered)`
  );

  // Known-good geometry from manual measurement of the 1752x522 lockup.
  assert.ok(Math.abs(bbox.w - 200) <= 12, `badge width drifted: ${bbox.w}`);
  assert.ok(Math.abs(bbox.h - 198) <= 12, `badge height drifted: ${bbox.h}`);
  // A rounded blob fills most of its box. Too low means the fill leaked or stalled; ~1.0 would
  // mean it swallowed the whole rectangle including neighbouring letters.
  assert.ok(coverage > 0.55 && coverage < 0.99, `badge coverage implausible: ${coverage.toFixed(2)}`);
  // The glyph sits inside the pink as enclosed holes; recovering none means it got punched out.
  assert.ok(holes > 1000, `गोवा glyph not recovered (only ${holes}px) — badge would ship hollow`);

  // A hard 0/255 alpha would alias badly once the browser upscales this on a retina screen.
  // Give boundary pixels partial alpha from their 3x3 mask coverage — and colour them from
  // their masked neighbours rather than the source, because the source just outside the badge
  // is green and would otherwise bleed a green halo around the pink.
  const out = new PNG({ width: bbox.w, height: bbox.h });
  const at = (x, y) => (y + bbox.y) * width + (x + bbox.x);

  for (let y = 0; y < bbox.h; y++) {
    for (let x = 0; x < bbox.w; x++) {
      const dst = (y * bbox.w + x) * 4;
      const src = at(x, y) * 4;

      if (mask[at(x, y)]) {
        out.data[dst] = png.data[src];
        out.data[dst + 1] = png.data[src + 1];
        out.data[dst + 2] = png.data[src + 2];
        out.data[dst + 3] = 255;
        continue;
      }

      let covered = 0, total = 0, r = 0, g = 0, b = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= bbox.w || ny >= bbox.h) continue;
          total++;
          if (mask[at(nx, ny)]) {
            covered++;
            const o = at(nx, ny) * 4;
            r += png.data[o];
            g += png.data[o + 1];
            b += png.data[o + 2];
          }
        }
      }

      if (covered === 0) {
        out.data[dst + 3] = 0;
        continue;
      }
      out.data[dst] = Math.round(r / covered);
      out.data[dst + 1] = Math.round(g / covered);
      out.data[dst + 2] = Math.round(b / covered);
      out.data[dst + 3] = Math.round((covered / total) * 255);
    }
  }

  await savePNG(out, path.join(OUT, "goa-badge.png"));
  console.log(`wrote studio/public/brand/goa-badge.png (${bbox.w}x${bbox.h})`);
}

// Un-multiply a logo shot on a black background: observed = fg * alpha (black contributes 0),
// so alpha ~= max channel and fg = observed / alpha. Gives clean antialiased edges instead of
// a jagged threshold cutout.
async function keyLogo(srcName, outName) {
  const png = await loadPNG(path.join(ASSETS, srcName));
  const { data } = png;
  let transparent = 0, opaque = 0;
  for (let i = 0; i < data.length; i += 4) {
    const l = Math.max(data[i], data[i + 1], data[i + 2]);
    if (l < 8) {
      data[i + 3] = 0;
      transparent++;
    } else {
      data[i] = Math.min(255, Math.round((data[i] * 255) / l));
      data[i + 1] = Math.min(255, Math.round((data[i + 1] * 255) / l));
      data[i + 2] = Math.min(255, Math.round((data[i + 2] * 255) / l));
      data[i + 3] = l;
      opaque++;
    }
  }
  assert.ok(transparent > 0, `${srcName}: nothing keyed out — is the background still black?`);
  assert.ok(opaque > 0, `${srcName}: everything keyed out — tolerance too aggressive`);

  await savePNG(png, path.join(OUT, outName));
  console.log(`wrote studio/public/brand/${outName} (${opaque} opaque, ${transparent} transparent)`);
}

// Nearest-neighbour scale-and-composite `src` onto `dst` at (dx, dy), sized to (w, h).
// Good enough for a small logo overlay on a plain field; not a general-purpose resizer.
function compositeScaled(dst, src, dx, dy, w, h) {
  for (let y = 0; y < h; y++) {
    const sy = Math.min(src.height - 1, Math.floor((y / h) * src.height));
    for (let x = 0; x < w; x++) {
      const sx = Math.min(src.width - 1, Math.floor((x / w) * src.width));
      const si = (sy * src.width + sx) * 4;
      const sa = src.data[si + 3] / 255;
      if (sa === 0) continue;
      const di = ((dy + y) * dst.width + (dx + x)) * 4;
      const da = dst.data[di + 3] / 255;
      const outA = sa + da * (1 - sa);
      for (let c = 0; c < 3; c++) {
        dst.data[di + c] =
          outA === 0 ? 0 : Math.round((src.data[si + c] * sa + dst.data[di + c] * da * (1 - sa)) / outA);
      }
      dst.data[di + 3] = Math.round(outA * 255);
    }
  }
}

// A pre-baked static OG image with zero dependency on ImageResponse/satori/sharp. The verify
// route falls back to this after two failed render attempts, so a rasterisation-level failure
// in that pipeline — the "Input buffer contains unsupported image format" bug this repo has
// hit before — still ends in a real image and a 200, not a 500 on a route crawlers request.
async function makeOgFallback() {
  const W = 1200, H = 630, BORDER = 16;
  const GREEN = [0x06, 0x57, 0x1e];
  const GOLD = [0xfb, 0xb8, 0x02];
  const png = new PNG({ width: W, height: H });

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const onBorder = x < BORDER || x >= W - BORDER || y < BORDER || y >= H - BORDER;
      const [r, g, b] = onBorder ? GOLD : GREEN;
      png.data[i] = r;
      png.data[i + 1] = g;
      png.data[i + 2] = b;
      png.data[i + 3] = 255;
    }
  }

  const logo = await loadPNG(path.join(VERIFY_OUT, "logo-stacked.png"));
  const logoW = 420;
  const logoH = Math.round((logo.height / logo.width) * logoW);
  compositeScaled(png, logo, Math.round((W - logoW) / 2), Math.round((H - logoH) / 2), logoW, logoH);

  const bbox = maskBBox(
    (() => {
      const nonGreen = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) {
        const o = i * 4;
        if (png.data[o] !== GREEN[0] || png.data[o + 1] !== GREEN[1] || png.data[o + 2] !== GREEN[2]) nonGreen[i] = 1;
      }
      return nonGreen;
    })(),
    W,
    H
  );
  // Sanity check that the logo actually composited (not just the border ring) — a silent
  // path mismatch would otherwise ship a fallback that's just a gold rectangle.
  const ringOnlyPixelCount = W * H - (W - 2 * BORDER) * (H - 2 * BORDER);
  assert.ok(
    bbox.count > ringOnlyPixelCount * 1.1,
    `og-fallback looks like border-only (${bbox.count}px non-green vs ${ringOnlyPixelCount}px ring) — logo composite may have failed`
  );

  await savePNG(png, path.join(VERIFY_OUT, "og-fallback.png"));
  console.log(`wrote verify/public/brand/og-fallback.png (${W}x${H})`);
}

await punchArch();
await extractBadge();
await keyLogo("Screenshot 2026-08-12 162618.png", "logo-stacked.png");

// The verify app shares the branding but needs only the logo.
mkdirSync(VERIFY_OUT, { recursive: true });
copyFileSync(path.join(OUT, "logo-stacked.png"), path.join(VERIFY_OUT, "logo-stacked.png"));
console.log("copied verify/public/brand/logo-stacked.png");

await makeOgFallback();
