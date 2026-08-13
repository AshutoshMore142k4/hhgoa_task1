import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { verify, extractToken } from "./token.ts";
import { extractToken as extractTokenClient } from "./extract-token.client.ts";

const SECRET = "test-secret-do-not-use-in-prod";

// Builds a token the same way studio/lib/token.ts's sign() does, without importing
// across the app boundary — keeps this app's test self-contained.
function makeToken(
  input: { name: string; roleCode: string; team: string; date: string },
  secret = SECRET
): string {
  const b64url = (buf: Buffer) => buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const payload = b64url(
    Buffer.from(`${input.roleCode}|${input.date.replace(/-/g, "")}|${input.team}|${input.name}`, "utf8")
  );
  const sig = b64url(crypto.createHmac("sha256", secret).update(payload).digest()).slice(0, 12);
  return `${payload}.${sig}`;
}

const INPUT = { name: "Madhavan Singh", roleCode: "FS", team: "Build Ship Repeat", date: "2026-10-28" };

// Golden vectors captured from studio's real sign(). makeToken() above is a transcription
// and could drift with it; these literals cannot. If this test fails, verify and studio
// have diverged and every genuine card is about to be rejected.
test("accepts a token literally produced by studio's signer", () => {
  const result = verify("RlN8MjAyNjEwMjh8QnVpbGQgU2hpcCBSZXBlYXR8TWFkaGF2YW4gU2luZ2g.rJJJObgtdTpc", SECRET);
  assert.deepEqual(result.valid && result.data, {
    name: "Madhavan Singh",
    role: "Full Stack",
    builderId: "HH-GOA-FS-0507",
    team: "Build Ship Repeat",
    date: "2026-10-28",
  });
});

test("accepts a studio token carrying non-ASCII name and a different role", () => {
  const result = verify("QUl8MjAyNjEwMzF8TW9uc29vbiBDaXJjdWl0fEFuYW55YSBJeWVyLVLDtsOf.IpQDf6a7Cc1T", SECRET);
  assert.deepEqual(result.valid && result.data, {
    name: "Ananya Iyer-Röß",
    role: "AI / ML",
    builderId: "HH-GOA-AI-8504",
    team: "Monsoon Circuit",
    date: "2026-10-31",
  });
});

// The payload delimiter is "|" and name is last precisely so a name may contain one. The
// team field is cleaned of delimiters upstream, so it can never eat into the name.
test("accepts a studio token whose name contains the delimiter", () => {
  const result = verify("RFN8MjAyNjEwMjl8U2hpcCBJdHxQaXBlfE5hbWU.RqrMYN7HzEJe", SECRET);
  assert.equal(result.valid && result.data.name, "Pipe|Name");
  assert.equal(result.valid && result.data.team, "Ship It");
  assert.equal(result.valid && result.data.role, "Design");
});

// An empty team segment must render as the solo label, not a blank field on the panel.
test("accepts a studio token with no team and shows the solo label", () => {
  const result = verify("QkV8MjAyNjEwMzB8fFNvbG8gU2Ft.6F7RmzHZ4ODa", SECRET);
  assert.equal(result.valid && result.data.name, "Solo Sam");
  assert.equal(result.valid && result.data.team, "SOLO BUILDER");
});

test("verifies a token signed with the matching secret", () => {
  const result = verify(makeToken(INPUT), SECRET);
  assert.equal(result.valid, true);
  assert.equal(result.valid && result.data.name, "Madhavan Singh");
  assert.equal(result.valid && result.data.date, "2026-10-28");
});

test("rejects a token signed with a different secret", () => {
  assert.equal(verify(makeToken(INPUT, "wrong-secret"), SECRET).valid, false);
});

test("rejects a tampered payload", () => {
  const [, sig] = makeToken(INPUT).split(".");
  const forged = Buffer.from("FS|20261028|Someone Else", "utf8").toString("base64url");
  assert.equal(verify(`${forged}.${sig}`, SECRET).valid, false);
});

test("rejects a token whose payload isn't the roleCode|date|name shape", () => {
  const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64url");
  const sign = (p: string) =>
    `${p}.${crypto.createHmac("sha256", SECRET).update(p).digest("base64url").slice(0, 12)}`;
  // Correctly signed, but structurally junk — must not throw, must not verify.
  assert.equal(verify(sign(b64("no delimiters at all")), SECRET).valid, false);
  assert.equal(verify(sign(b64("FS|notadate|Name")), SECRET).valid, false);
  assert.equal(verify(sign(b64("|20261028|Name")), SECRET).valid, false);
  assert.equal(verify(sign(b64("FS|20261028|")), SECRET).valid, false);
});

test("rejects malformed tokens", () => {
  assert.equal(verify("garbage", SECRET).valid, false);
  assert.equal(verify("", SECRET).valid, false);
  assert.equal(verify(".", SECRET).valid, false);
  assert.equal(verify("a.b", SECRET).valid, false);
});

test("throws rather than reporting invalid when the secret is missing", () => {
  // A missing secret must never be answered with "not verified" — that accuses a real
  // card. Callers are expected to check the env var and render an unconfigured state.
  assert.throws(() => verify(makeToken(INPUT), ""), /HHGOA_SIGNING_SECRET/);
});

test("extractToken pulls the token out of a full verify URL", () => {
  const token = makeToken(INPUT);
  assert.equal(extractToken(`https://verify.hhgoa.com/v/${token}`), token);
  assert.equal(extractToken(`  https://verify.hhgoa.com/v/${token}?utm=x  `), token);
  assert.equal(extractToken(`https://verify.hhgoa.com/v/${token}#top`), token);
});

test("extractToken accepts a bare pasted token", () => {
  const token = makeToken(INPUT);
  assert.equal(extractToken(token), token);
  assert.equal(extractToken(`  ${token}  `), token);
});

test("extractToken rejects junk input", () => {
  assert.equal(extractToken("not a token at all"), null);
  assert.equal(extractToken(""), null);
  assert.equal(extractToken("   "), null);
  assert.equal(extractToken("https://example.com/"), null);
});

// A QR at the venue can say anything. Whatever comes back is interpolated straight into a
// route, so the URL branch must enforce the same token shape as the bare branch.
test("extractToken rejects a /v/ path that isn't a token", () => {
  assert.equal(extractToken("https://example.com/v/anything"), null);
  assert.equal(extractToken("https://example.com/v/%"), null);
  assert.equal(extractToken("https://example.com/v/<script>alert(1)</script>"), null);
  assert.equal(extractToken("https://example.com/v/../../admin.x"), null);
});

// The client bundle can't import token.ts (node:crypto), so extract-token.client.ts holds a
// copy of the regex. This is the only thing keeping the two from drifting apart.
test("the client-safe extractToken agrees with the server copy", () => {
  const token = makeToken(INPUT);
  const inputs = [
    token,
    `  ${token}  `,
    `https://verify.hhgoa.com/v/${token}`,
    `https://verify.hhgoa.com/v/${token}?utm=qr#top`,
    "https://example.com/",
    "https://example.com/v/anything",
    "https://example.com/v/%",
    "not a token at all",
    "",
    "   ",
  ];
  for (const input of inputs) {
    assert.equal(extractTokenClient(input), extractToken(input), `mismatch for ${JSON.stringify(input)}`);
  }
});
