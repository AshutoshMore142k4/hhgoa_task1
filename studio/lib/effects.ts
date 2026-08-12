import { CARD_GREEN, CARD_CREAM } from "./layout";

export const EFFECTS = ["normal", "pop", "pixel", "duotone"] as const;
export type Effect = (typeof EFFECTS)[number];

export const EFFECT_LABELS: Record<Effect, string> = {
  normal: "Normal",
  pop: "Pop",
  pixel: "Pixel",
  duotone: "Duotone",
};

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const PIXEL_BLOCKS = 34; // blocks across the photo's width, independent of export scale

/**
 * Applies an effect to a rectangle of an already-drawn canvas.
 *
 * `x/y/w/h` are in the caller's logical (pre-scale) coordinate space. getImageData and
 * putImageData bypass the canvas transform and address raw device pixels, so every
 * coordinate handed to them is multiplied by `scale` here. Getting this wrong silently
 * processes the wrong quadrant of the image.
 */
export function applyEffect(
  ctx: CanvasRenderingContext2D,
  effect: Effect,
  x: number,
  y: number,
  w: number,
  h: number,
  scale = 1
): void {
  if (effect === "normal") return;

  const dx = Math.round(x * scale);
  const dy = Math.round(y * scale);
  const dw = Math.round(w * scale);
  const dh = Math.round(h * scale);
  if (dw <= 0 || dh <= 0) return;

  if (effect === "pixel") {
    const sw = Math.max(1, PIXEL_BLOCKS);
    const sh = Math.max(1, Math.round((PIXEL_BLOCKS * h) / w));
    const small = document.createElement("canvas");
    small.width = sw;
    small.height = sh;
    const sctx = small.getContext("2d")!;
    // Source rect reads device pixels; destination rect is drawn through the transform.
    sctx.drawImage(ctx.canvas, dx, dy, dw, dh, 0, 0, sw, sh);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(x, y, w, h);
    ctx.drawImage(small, 0, 0, sw, sh, x, y, w, h);
    ctx.restore();
    return;
  }

  const img = ctx.getImageData(dx, dy, dw, dh);
  const d = img.data;

  if (effect === "pop") {
    const sat = 1.45;
    const contrast = 1.2;
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i], g = d[i + 1], b = d[i + 2];
      const lum = 0.3 * r + 0.59 * g + 0.11 * b;
      r = lum + (r - lum) * sat;
      g = lum + (g - lum) * sat;
      b = lum + (b - lum) * sat;
      r = (r - 128) * contrast + 128;
      g = (g - 128) * contrast + 128;
      b = (b - 128) * contrast + 128;
      // Posterize to 6 levels to echo the card's flat-colour illustration style.
      d[i] = Math.max(0, Math.min(255, Math.round(r / 51) * 51));
      d[i + 1] = Math.max(0, Math.min(255, Math.round(g / 51) * 51));
      d[i + 2] = Math.max(0, Math.min(255, Math.round(b / 51) * 51));
    }
  } else if (effect === "duotone") {
    const [dr, dg, db] = hexToRgb(CARD_GREEN);
    const [lr, lg, lb] = hexToRgb(CARD_CREAM);
    for (let i = 0; i < d.length; i += 4) {
      const t = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255;
      d[i] = dr + (lr - dr) * t;
      d[i + 1] = dg + (lg - dg) * t;
      d[i + 2] = db + (lb - db) * t;
    }
  }

  ctx.putImageData(img, dx, dy);
}
