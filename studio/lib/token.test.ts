import { test } from "node:test";
import assert from "node:assert/strict";
import QRCode from "qrcode";
import { sign, verify, expand } from "./token.ts";
import { builderId as makeBuilderId, builderTitle } from "./builderId.ts";
import { QRBOX, EXPORT_SCALE } from "./layout.ts";

const SECRET = "test-secret-do-not-use-in-prod";
const INPUT = { name: "Madhavan Singh", roleCode: "FS", date: "2026-08-12" };

test("sign then verify roundtrips the signed fields", () => {
  const result = verify(sign(INPUT, SECRET), SECRET);
  assert.equal(result.valid, true);
  assert.equal(result.valid && result.data.name, INPUT.name);
  assert.equal(result.valid && result.data.date, INPUT.date);
  assert.equal(result.valid && result.data.role, "Full Stack");
});

test("verify re-derives builderId and title rather than trusting the token", () => {
  const result = verify(sign(INPUT, SECRET), SECRET);
  assert.equal(result.valid, true);
  assert.equal(result.valid && result.data.builderId, makeBuilderId(INPUT.name, INPUT.roleCode));
  assert.equal(result.valid && result.data.title, builderTitle(INPUT.name, INPUT.roleCode));
});

test("tampered payload is rejected", () => {
  const [payload, sig] = sign(INPUT, SECRET).split(".");
  const flipped = payload.slice(0, -1) + (payload.at(-1) === "A" ? "B" : "A");
  assert.equal(verify(`${flipped}.${sig}`, SECRET).valid, false);
});

test("tampered signature is rejected", () => {
  const [payload, sig] = sign(INPUT, SECRET).split(".");
  const flipped = sig.slice(0, -1) + (sig.at(-1) === "A" ? "B" : "A");
  assert.equal(verify(`${payload}.${flipped}`, SECRET).valid, false);
});

test("wrong secret is rejected", () => {
  assert.equal(verify(sign(INPUT, SECRET), "a-different-secret").valid, false);
});

test("malformed tokens are rejected without throwing", () => {
  for (const bad of ["", "no-dot", ".", "a.b", "!!!.???"]) {
    assert.equal(verify(bad, SECRET).valid, false, `should reject ${JSON.stringify(bad)}`);
  }
});

test("names containing the delimiter survive the roundtrip", () => {
  const tricky = { ...INPUT, name: "Bar | Baz | Qux" };
  const result = verify(sign(tricky, SECRET), SECRET);
  assert.equal(result.valid, true);
  assert.equal(result.valid && result.data.name, tricky.name);
});

test("unicode names survive the roundtrip", () => {
  const unicode = { ...INPUT, name: "गोवा Builder 🏖️" };
  const result = verify(sign(unicode, SECRET), SECRET);
  assert.equal(result.valid, true);
  assert.equal(result.valid && result.data.name, unicode.name);
});

test("expand maps an unknown role code to itself rather than crashing", () => {
  assert.equal(expand({ name: "X", roleCode: "ZZ", date: "2026-08-12" }).role, "ZZ");
});

// The whole point of the compact payload: keep the QR low-version so it stays scannable
// at the size the card artwork's QR box allows. Derived from the real layout constants and
// EXPORT_SCALE so shrinking the box or fattening the payload fails here rather than in the wild.
test("a realistic production URL stays scannable in the card's QR box", async () => {
  const longestName = "Priyanka Venkataraman".padEnd(40, "x"); // API clamps names to 40 chars
  const token = sign({ name: longestName, roleCode: "FS", date: "2026-10-28" }, SECRET);
  const url = `https://hhgoa-verify.vercel.app/v/${token}`;
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });

  const drawnPx = (Math.min(QRBOX.w, QRBOX.h) - 16) * EXPORT_SCALE;
  const pxPerModule = drawnPx / (qr.modules.size + 2);

  // 3 px/module is the practical floor for scanning off a screen; well clear of it means
  // the code survives the downscaling X applies to shared images.
  assert.ok(
    pxPerModule >= 5,
    `only ${pxPerModule.toFixed(2)} px/module (QR v${qr.version}, url ${url.length} chars)`
  );
});
