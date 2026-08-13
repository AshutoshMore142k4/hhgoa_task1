import { test } from "node:test";
import assert from "node:assert/strict";
import { builderNumber, builderId, cleanTeam, TEAM_MAX, ROLES } from "./builderId.ts";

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

// The "|" is the token payload's field delimiter. A team name carrying one would shift
// every field after it when decoded, so it must never survive cleaning.
test("cleanTeam strips the payload delimiter", () => {
  assert.equal(cleanTeam("Build|Ship|Repeat"), "Build Ship Repeat");
  assert.ok(!cleanTeam("a|b").includes("|"));
});

test("cleanTeam trims, collapses whitespace and clamps to TEAM_MAX", () => {
  assert.equal(cleanTeam("  Build   Ship  "), "Build Ship");
  assert.equal(cleanTeam("T".repeat(80)).length, TEAM_MAX);
  assert.equal(cleanTeam(""), "");
});

// GOLDEN VECTORS — these exact literals are duplicated in verify/lib/token.test.ts.
// The signed token carries roleCode|date|team|name; the verify app re-derives builderId
// from its own copy of builderId.ts. If either copy's hash drifts, a scanned card would
// display a different ID than the card in the holder's hand — so both suites pin the same
// expected output and fail independently.
test("golden vectors match the verify app's copy of builderId.ts", () => {
  assert.equal(builderId("Madhavan Singh", "FS"), "HH-GOA-FS-0507");
  assert.equal(builderId("Priyanka Venkataraman", "FS"), "HH-GOA-FS-3830");
  assert.equal(builderId("Ashutosh More", "AI"), builderId("  ashutosh more  ", "AI"));
});
