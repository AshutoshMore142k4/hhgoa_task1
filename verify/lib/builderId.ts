// Verbatim twin of studio/lib/builderId.ts. The signed token carries
// roleCode|date|team|name — builderId is a pure function of name+role and is re-derived
// here, so this file MUST stay byte-identical to studio's copy (below this header) or
// verified cards will show a different ID than the card in the holder's hand.
// token.test.ts pins the derived values with golden vectors.
export const ROLES = [
  { label: "Full Stack", code: "FS" },
  { label: "Frontend", code: "FE" },
  { label: "Backend", code: "BE" },
  { label: "AI / ML", code: "AI" },
  { label: "Design", code: "DS" },
  { label: "Product", code: "PM" },
  { label: "DevOps", code: "OP" },
  { label: "Mobile", code: "MB" },
] as const;

export type RoleCode = (typeof ROLES)[number]["code"];

// djb2 string hash — deterministic, no crypto needed, just needs to spread inputs well.
function hash(str: string): number {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function builderNumber(name: string, roleCode: string): string {
  const n = hash(`${name.trim().toLowerCase()}::${roleCode}`) % 10000;
  return String(n).padStart(4, "0");
}

export function builderId(name: string, roleCode: string): string {
  return `HH-GOA-${roleCode}-${builderNumber(name, roleCode)}`;
}

// The card's pink bar used to carry a generated "builder title" (e.g. "Sunset Runner").
// It now carries the holder's team name, which is user-supplied and therefore travels in
// the signed token rather than being derived here.
export const TEAM_MAX = 24;

/** Shown on the card and the verifier when someone isn't on a team. */
export const SOLO_TEAM = "SOLO BUILDER";

/**
 * Team names are user input that ends up inside a "|"-delimited token payload, so the
 * delimiter has to go or it would shift every field after it when decoded.
 */
export function cleanTeam(team: string): string {
  return team.replace(/\|/g, " ").replace(/\s+/g, " ").trim().slice(0, TEAM_MAX);
}
