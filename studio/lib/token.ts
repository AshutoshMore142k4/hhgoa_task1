// HMAC-signed builder card token, encoded into the card's QR.
//
// The payload is deliberately tiny: QR module density drives whether a phone can
// actually scan the code off a screen. Sending builderId/title would push the QR
// from version 5 to version 10 (2.2 px/module at the card's QR box size, below the
// ~3 px floor). Both are pure functions of name+role, so verify() re-derives them.
import crypto from "node:crypto";
import { ROLES, SOLO_TEAM, builderId as makeBuilderId, cleanTeam } from "./builderId.ts";

export type CardInput = {
  name: string;
  roleCode: string;
  team: string;
  date: string; // YYYY-MM-DD
};

export type CardData = {
  name: string;
  role: string;
  builderId: string;
  team: string;
  date: string;
};

const SIG_LEN = 12; // 72 bits — ample against casual forgery, 4 chars shorter than base64 default

function base64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64urlDecode(str: string): Buffer {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  return Buffer.from(padded + pad, "base64");
}

function hmac(payload: string, secret: string): string {
  return base64url(crypto.createHmac("sha256", secret).update(payload).digest()).slice(0, SIG_LEN);
}

// roleCode, date and team are all delimiter-free (team via cleanTeam), so name goes last
// and may still contain any character including "|".
function encodePayload(input: CardInput): string {
  const team = cleanTeam(input.team ?? "");
  const compact = `${input.roleCode}|${input.date.replace(/-/g, "")}|${team}|${input.name}`;
  return base64url(Buffer.from(compact, "utf8"));
}

function decodePayload(payload: string): CardInput | null {
  const raw = base64urlDecode(payload).toString("utf8");
  const parts = raw.split("|");
  if (parts.length < 4) return null;

  const [roleCode, date, team] = parts;
  // Everything after the third delimiter is the name, so a "|" in someone's name survives.
  const name = parts.slice(3).join("|");
  if (!roleCode || !name || !/^\d{8}$/.test(date)) return null;

  return {
    roleCode,
    team,
    name,
    date: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6, 8)}`,
  };
}

export function expand(input: CardInput): CardData {
  const role = ROLES.find((r) => r.code === input.roleCode);
  return {
    name: input.name,
    role: role?.label ?? input.roleCode,
    builderId: makeBuilderId(input.name, input.roleCode),
    team: cleanTeam(input.team ?? "") || SOLO_TEAM,
    date: input.date,
  };
}

export function sign(input: CardInput, secret: string): string {
  if (!secret) throw new Error("HHGOA_SIGNING_SECRET is not set");
  const payload = encodePayload(input);
  return `${payload}.${hmac(payload, secret)}`;
}

export function verify(
  token: string,
  secret: string
): { valid: true; data: CardData } | { valid: false } {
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
    return { valid: true, data: expand(input) };
  } catch {
    return { valid: false };
  }
}
