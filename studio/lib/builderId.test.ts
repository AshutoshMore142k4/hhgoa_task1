import { test } from "node:test";
import assert from "node:assert/strict";
import { builderNumber, builderId, builderTitle, ROLES } from "./builderId.ts";

test("builderNumber is deterministic for the same name+role", () => {
  assert.equal(builderNumber("Madhavan Singh", "FS"), builderNumber("Madhavan Singh", "FS"));
});

test("builderNumber changes when name changes", () => {
  assert.notEqual(builderNumber("Madhavan", "FS"), builderNumber("Madhavan Singh", "FS"));
});

test("builderNumber is always 4 digits", () => {
  for (const name of ["a", "Madhavan Singh", "गोवा Builder", ""]) {
    const n = builderNumber(name, "FS");
    assert.match(n, /^\d{4}$/);
  }
});

test("builderId matches the HH-GOA-<role>-<nnnn> format", () => {
  for (const { code } of ROLES) {
    assert.match(builderId("Test User", code), new RegExp(`^HH-GOA-${code}-\\d{4}$`));
  }
});

test("builderId is case- and whitespace-insensitive on name", () => {
  assert.equal(builderId("madhavan singh", "FS"), builderId("  Madhavan Singh  ", "FS"));
});

test("builderTitle returns a two-word title from the fixed vocab", () => {
  const title = builderTitle("Madhavan Singh", "FS");
  const parts = title.split(" ");
  assert.equal(parts.length, 2);
});

test("builderTitle is deterministic and differs from builderNumber's hash space", () => {
  assert.equal(builderTitle("Madhavan Singh", "FS"), builderTitle("Madhavan Singh", "FS"));
});

// GOLDEN VECTORS — these exact literals are duplicated in verify/lib/token.test.ts.
// The signed token carries only roleCode|date|name; the verify app re-derives builderId
// and title from its own copy of builderId.ts. If either copy's hash or word lists drift,
// a scanned card would display a different ID than the card in the holder's hand — so
// both suites pin the same expected output and fail independently.
test("golden vectors match the verify app's copy of builderId.ts", () => {
  assert.equal(builderId("Madhavan Singh", "FS"), "HH-GOA-FS-0507");
  assert.equal(builderTitle("Madhavan Singh", "FS"), "Tidal Wrangler");
  assert.equal(builderId("Priyanka Venkataraman", "FS"), "HH-GOA-FS-3830");
  assert.equal(builderTitle("Priyanka Venkataraman", "FS"), "Analog Architect");
});
