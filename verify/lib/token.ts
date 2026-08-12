// Validates HMAC-signed builder card tokens. Read-only twin of studio/lib/token.ts —
// verify never signs, so it carries no sign() function even though the secret is shared.
// The wire format is studio's and is NOT negotiable here: base64url("roleCode|YYYYMMDD|name")
// + "." + first 12 chars of base64url(HMAC-SHA256(payload)). builderId and title are absent
// from the payload (QR density) and are re-derived via expand().
import crypto from "node:crypto";
import { ROLES, builderId as makeBuilderId, builderTitle } from "./builderId.ts";

export type CardData = {
  name: string;
  role: string;
  builderId: string;
  title: string;
  date: string;
};

const SIG_LEN = 12; // must match studio's SIG_LEN — a mismatch rejects every genuine card

function base64urlDecode(str: string): Buffer {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  return Buffer.from(padded + pad, "base64");
}

function base64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function hmac(payload: string, secret: string): string {
  return base64url(crypto.createHmac("sha256", secret).update(payload).digest()).slice(0, SIG_LEN);
}

// roleCode and date are fixed-width, so name goes last and may contain any character
// including the "|" delimiter.
function decodePayload(payload: string): { roleCode: string; name: string; date: string } | null {
  const raw = base64urlDecode(payload).toString("utf8");
  const first = raw.indexOf("|");
  const second = raw.indexOf("|", first + 1);
  if (first < 0 || second < 0) return null;

  const roleCode = raw.slice(0, first);
  const date = raw.slice(first + 1, second);
  const name = raw.slice(second + 1);
  if (!roleCode || !name || !/^\d{8}$/.test(date)) return null;

  return { roleCode, name, date: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}` };
}

export function verify(token: string, secret: string): { valid: true; data: CardData } | { valid: false } {
  if (!secret) throw new Error("HHGOA_SIGNING_SECRET is not set");
  const dot = token.indexOf(".");
  if (dot < 0) return { valid: false };
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);

  const expected = hmac(payload, secret);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }

  try {
    const input = decodePayload(payload);
    if (!input) return { valid: false };
    return {
      valid: true,
      data: {
        name: input.name,
        role: ROLES.find((r) => r.code === input.roleCode)?.label ?? input.roleCode,
        builderId: makeBuilderId(input.name, input.roleCode),
        title: builderTitle(input.name, input.roleCode),
        date: input.date,
      },
    };
  } catch {
    return { valid: false };
  }
}

// Accepts a bare token, a full verify URL, or either with surrounding whitespace —
// used by the paste-a-link-or-token landing input and by the QR scanner. The token shape
// is enforced on both branches: a QR pointing at some unrelated site's /v/ path, or one
// carrying a stray "%", must not become a route we navigate to.
const TOKEN = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

export function extractToken(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const candidate = trimmed.match(/\/v\/([^\/\s?#]+)/)?.[1] ?? trimmed;
  return TOKEN.test(candidate) ? candidate : null;
}
