// Verbatim twin of studio/lib/builderId.ts. The signed token carries only
// roleCode|date|name — builderId and title are pure functions of name+role and are
// re-derived here, so this file MUST stay byte-identical to studio's copy or verified
// cards will show the wrong ID and title. token.test.ts pins the derived values.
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

const TITLE_ADJ = ["Signal", "Rhythm", "Sunset", "Horizon", "Current", "Circuit", "Monsoon", "Tidal", "Analog", "Neon"];
const TITLE_NOUN = ["Booster", "Weaver", "Runner", "Anchor", "Pilot", "Forger", "Wrangler", "Surfer", "Architect", "Conductor"];

export function builderTitle(name: string, roleCode: string): string {
  const h = hash(`${name.trim().toLowerCase()}::${roleCode}::title`);
  const adj = TITLE_ADJ[h % TITLE_ADJ.length];
  const noun = TITLE_NOUN[(h >> 4) % TITLE_NOUN.length];
  return `${adj} ${noun}`;
}
