import QRCode from "qrcode";
import JsBarcode from "jsbarcode";
import { applyEffect, type Effect } from "./effects";
import { SOLO_TEAM } from "./builderId";
import {
  ARCH,
  BARCODE_BOX,
  BUILDERID_VALUE,
  CARD,
  CARD_CREAM,
  CARD_GOLD,
  CARD_GREEN,
  CARD_PINK,
  EXPORT_SCALE,
  NAMEPLATE,
  PFP,
  QRBOX,
  QRBOX_INSET,
  STACK_VALUE,
  TITLEBAR,
} from "./layout";

export type CardFields = {
  name: string;
  role: string;
  team: string;
  builderId: string;
  verifyUrl: string;
};

export type Transform = { scale: number; offsetX: number; offsetY: number };

export const IDENTITY: Transform = { scale: 1, offsetX: 0, offsetY: 0 };

function setupCanvas(canvas: HTMLCanvasElement, w: number, h: number): CanvasRenderingContext2D {
  canvas.width = w * EXPORT_SCALE;
  canvas.height = h * EXPORT_SCALE;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(EXPORT_SCALE, 0, 0, EXPORT_SCALE, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}

let templatePromise: Promise<HTMLImageElement> | null = null;
let logoPromise: Promise<HTMLImageElement> | null = null;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load ${src}`));
    img.src = src;
  });
}

export function loadTemplate(): Promise<HTMLImageElement> {
  templatePromise ??= loadImage("/brand/template-front.png");
  return templatePromise;
}

export function loadLogo(): Promise<HTMLImageElement> {
  logoPromise ??= loadImage("/brand/logo-stacked.png");
  return logoPromise;
}

// Cover-fit: fills the box entirely, cropping the overflowing axis. `t` layers the
// user's pan/zoom on top so off-centre and landscape photos can be recentred.
// When the photo is cropped vertically, centring tends to slice the top of someone's
// head off — faces sit above the midline in most portraits. Bias the visible window
// upward instead of centring. Horizontal crops stay centred.
const VERTICAL_CROP_BIAS = 0.36;

function coverRect(
  img: { width: number; height: number },
  box: { x: number; y: number; w: number; h: number },
  t: Transform
) {
  const base = Math.max(box.w / img.width, box.h / img.height);
  const scale = base * t.scale;
  const dw = img.width * scale;
  const dh = img.height * scale;
  const overflowY = dh - box.h;
  return {
    dx: box.x + (box.w - dw) / 2 + t.offsetX,
    dy: box.y - overflowY * VERTICAL_CROP_BIAS + t.offsetY,
    dw,
    dh,
  };
}

function drawPhotoInBox(
  ctx: CanvasRenderingContext2D,
  photo: ImageBitmap,
  box: { x: number; y: number; w: number; h: number },
  t: Transform,
  effect: Effect
) {
  const { dx, dy, dw, dh } = coverRect(photo, box, t);
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.drawImage(photo, dx, dy, dw, dh);
  ctx.restore();
  applyEffect(ctx, effect, box.x, box.y, box.w, box.h, EXPORT_SCALE);
}

// Shrinks to fit, never grows past `startSize` — long names stay inside the plate.
function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, font: string) {
  let size = startSize;
  do {
    ctx.font = `${size}px ${font}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  } while (size > 8);
  return size;
}

async function qrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 512,
    color: { dark: CARD_GREEN, light: CARD_CREAM },
  });
}

function barcodeCanvas(value: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  JsBarcode(c, value, {
    format: "CODE128B",
    displayValue: false,
    margin: 0,
    background: CARD_CREAM,
    lineColor: "#000000",
    width: 2,
    height: 100,
  });
  return c;
}

export async function renderFront(
  canvas: HTMLCanvasElement,
  photo: ImageBitmap | null,
  fields: CardFields,
  effect: Effect,
  transform: Transform,
  fonts: { display: string; mono: string }
): Promise<void> {
  const ctx = setupCanvas(canvas, CARD.w, CARD.h);

  if (photo) {
    drawPhotoInBox(ctx, photo, ARCH, transform, effect);
  } else {
    ctx.fillStyle = CARD_CREAM;
    ctx.fillRect(ARCH.x, ARCH.y, ARCH.w, ARCH.h);
  }

  // Template last: its punched-out arch lets the photo show through while the
  // ornament, columns and shell crown land on top.
  const template = await loadTemplate();
  ctx.drawImage(template, 0, 0, CARD.w, CARD.h);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const name = (fields.name || "YOUR NAME").toUpperCase();
  const nameSize = fitText(ctx, name, NAMEPLATE.w - 80, 74, fonts.display);
  ctx.font = `${nameSize}px ${fonts.display}`;
  ctx.fillStyle = CARD_GREEN;
  ctx.fillText(name, NAMEPLATE.x + NAMEPLATE.w / 2, NAMEPLATE.y + NAMEPLATE.h / 2 + 2);

  const team = (fields.team || SOLO_TEAM).toUpperCase();
  const teamSize = fitText(ctx, team, TITLEBAR.w - 190, 46, fonts.display);
  ctx.font = `${teamSize}px ${fonts.display}`;
  ctx.fillStyle = CARD_GOLD;
  ctx.fillText(team, TITLEBAR.x + TITLEBAR.w / 2, TITLEBAR.y + TITLEBAR.h / 2 + 1);

  const role = (fields.role || "BUILDER").toUpperCase();
  const roleSize = fitText(ctx, role, STACK_VALUE.x2 - STACK_VALUE.x1 - 10, 34, fonts.mono);
  ctx.font = `bold ${roleSize}px ${fonts.mono}`;
  ctx.fillStyle = CARD_GREEN;
  ctx.fillText(role, (STACK_VALUE.x1 + STACK_VALUE.x2) / 2, STACK_VALUE.y);

  const bid = fields.builderId || "HH-GOA-XXXX";
  const bidSize = fitText(ctx, bid, BUILDERID_VALUE.x2 - BUILDERID_VALUE.x1 - 10, 34, fonts.mono);
  ctx.font = `bold ${bidSize}px ${fonts.mono}`;
  ctx.fillText(bid, (BUILDERID_VALUE.x1 + BUILDERID_VALUE.x2) / 2, BUILDERID_VALUE.y);

  // The template prints a hatched "QR CODE HERE" placeholder. Cover its interior with
  // cream (leaving the drawn border intact) so no hatching peeks out around the QR.
  ctx.fillStyle = CARD_CREAM;
  ctx.fillRect(
    QRBOX.x + QRBOX_INSET,
    QRBOX.y + QRBOX_INSET,
    QRBOX.w - QRBOX_INSET * 2,
    QRBOX.h - QRBOX_INSET * 2
  );

  const qr = await loadImage(await qrDataUrl(fields.verifyUrl));
  const qrSize = Math.min(QRBOX.w, QRBOX.h) - 16;
  ctx.drawImage(
    qr,
    QRBOX.x + (QRBOX.w - qrSize) / 2,
    QRBOX.y + (QRBOX.h - qrSize) / 2,
    qrSize,
    qrSize
  );

  // Paint over the template's decorative barcode with a real scannable Code128.
  const bc = barcodeCanvas(fields.builderId || "HHGOA2026");
  ctx.fillStyle = CARD_CREAM;
  ctx.fillRect(BARCODE_BOX.x - 4, BARCODE_BOX.y - 2, BARCODE_BOX.w + 8, BARCODE_BOX.h + 4);
  ctx.drawImage(bc, BARCODE_BOX.x, BARCODE_BOX.y, BARCODE_BOX.w, BARCODE_BOX.h);
}

export async function renderBack(
  canvas: HTMLCanvasElement,
  fields: CardFields,
  fonts: { display: string; mono: string }
): Promise<void> {
  const ctx = setupCanvas(canvas, CARD.w, CARD.h);

  ctx.fillStyle = CARD_GREEN;
  ctx.fillRect(0, 0, CARD.w, CARD.h);

  // Cream frame, matching the front's border inset.
  ctx.strokeStyle = CARD_CREAM;
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, CARD.w - 52, CARD.h - 52);
  ctx.strokeStyle = CARD_GOLD;
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, CARD.w - 84, CARD.h - 84);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const logo = await loadLogo();
  const logoW = 360;
  const logoH = (logo.height / logo.width) * logoW;
  ctx.drawImage(logo, (CARD.w - logoW) / 2, 112, logoW, logoH);

  ctx.font = `20px ${fonts.mono}`;
  ctx.fillStyle = CARD_CREAM;
  ctx.fillText("GOA, INDIA  ·  28–31 OCT 2026", CARD.w / 2, 112 + logoH + 46);

  // Holder's name — the back has to identify who the pass belongs to.
  const name = (fields.name || "YOUR NAME").toUpperCase();
  const nameSize = fitText(ctx, name, CARD.w - 220, 60, fonts.display);
  ctx.font = `${nameSize}px ${fonts.display}`;
  ctx.fillStyle = CARD_CREAM;
  ctx.fillText(name, CARD.w / 2, 610);

  // Team band, echoing the front's pink bar.
  const bandY = 664;
  ctx.fillStyle = CARD_PINK;
  ctx.fillRect(140, bandY, CARD.w - 280, 78);
  const team = (fields.team || SOLO_TEAM).toUpperCase();
  const teamSize = fitText(ctx, team, CARD.w - 340, 42, fonts.display);
  ctx.font = `${teamSize}px ${fonts.display}`;
  ctx.fillStyle = CARD_GOLD;
  ctx.fillText(team, CARD.w / 2, bandY + 41);

  ctx.font = `24px ${fonts.mono}`;
  ctx.fillStyle = CARD_CREAM;
  ctx.fillText((fields.role || "BUILDER").toUpperCase(), CARD.w / 2, bandY + 122);

  const qr = await loadImage(await qrDataUrl(fields.verifyUrl));
  const qrSize = 330;
  const qrY = 860;
  ctx.fillStyle = CARD_CREAM;
  ctx.fillRect((CARD.w - qrSize) / 2 - 14, qrY - 14, qrSize + 28, qrSize + 28);
  ctx.drawImage(qr, (CARD.w - qrSize) / 2, qrY, qrSize, qrSize);

  ctx.font = `bold 26px ${fonts.mono}`;
  ctx.fillStyle = CARD_GOLD;
  ctx.fillText("SCAN TO VERIFY", CARD.w / 2, qrY + qrSize + 54);

  ctx.font = `22px ${fonts.mono}`;
  ctx.fillStyle = CARD_CREAM;
  ctx.fillText(fields.builderId || "HH-GOA-XXXX", CARD.w / 2, qrY + qrSize + 94);

  ctx.font = `18px ${fonts.mono}`;
  ctx.fillStyle = CARD_GOLD;
  ctx.fillText("LESS NOISE. MORE SIGNAL.", CARD.w / 2, qrY + qrSize + 150);

  // Footer strip, inset to sit inside the gold frame rather than across it.
  ctx.fillStyle = CARD_PINK;
  ctx.fillRect(46, CARD.h - 118, CARD.w - 92, 56);
  ctx.font = `bold 24px ${fonts.mono}`;
  ctx.fillStyle = CARD_GOLD;
  ctx.fillText("#FRAMEINGOA", CARD.w / 2, CARD.h - 90);
}

// Lays text along a circle, one glyph at a time. `invert` flips the baseline so bottom-arc
// text still reads left-to-right instead of upside down.
function arcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  centreAngle: number,
  invert: boolean,
  font: string,
  colour: string,
  letterSpacing = 6
) {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const chars = [...text];
  const widths = chars.map((c) => ctx.measureText(c).width + letterSpacing);
  const totalAngle = widths.reduce((a, b) => a + b, 0) / radius;
  let angle = centreAngle + (invert ? totalAngle / 2 : -totalAngle / 2);

  for (let i = 0; i < chars.length; i++) {
    const step = widths[i] / radius;
    const a = angle + (invert ? -step / 2 : step / 2);
    ctx.save();
    ctx.translate(cx + radius * Math.cos(a), cy + radius * Math.sin(a));
    ctx.rotate(invert ? a - Math.PI / 2 : a + Math.PI / 2);
    ctx.fillText(chars[i], 0, 0);
    ctx.restore();
    angle += invert ? -step : step;
  }
  ctx.restore();
}

export async function renderPfp(
  canvas: HTMLCanvasElement,
  photo: ImageBitmap | null,
  effect: Effect,
  transform: Transform,
  fonts: { display: string; mono: string }
): Promise<void> {
  const ctx = setupCanvas(canvas, PFP.w, PFP.h);

  ctx.fillStyle = CARD_GREEN;
  ctx.fillRect(0, 0, PFP.w, PFP.h);

  const cx = PFP.w / 2;
  const cy = PFP.h / 2;
  const outerR = PFP.w / 2;
  const innerR = outerR - 92; // branded ring band

  // X masks profile pictures to a circle, so the photo fills the whole square and all
  // branding lives inside the ring — anything outside the circle would be cropped away.
  if (photo) {
    const box = { x: 0, y: 0, w: PFP.w, h: PFP.h };
    const { dx, dy, dw, dh } = coverRect(photo, box, transform);
    ctx.drawImage(photo, dx, dy, dw, dh);
    applyEffect(ctx, effect, 0, 0, PFP.w, PFP.h, EXPORT_SCALE);
  }

  // Ring band: outer circle clockwise, inner circle anticlockwise leaves an annulus.
  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2, false);
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
  ctx.fillStyle = CARD_GREEN;
  ctx.fill();

  ctx.strokeStyle = CARD_GOLD;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, outerR - 8, 0, Math.PI * 2);
  ctx.stroke();

  const textR = (innerR + outerR) / 2 + 2;
  arcText(ctx, "HACKER HOUSE GOA 2026", cx, cy, textR, -Math.PI / 2, false, `bold 47px ${fonts.mono}`, CARD_GOLD);
  arcText(ctx, "#FRAMEINGOA", cx, cy, textR, Math.PI / 2, true, `bold 47px ${fonts.mono}`, CARD_CREAM);

  // Side dots separating the two arcs.
  ctx.fillStyle = CARD_PINK;
  for (const a of [0, Math.PI]) {
    ctx.beginPath();
    ctx.arc(cx + textR * Math.cos(a), cy + textR * Math.sin(a), 11, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png");
  });
}
