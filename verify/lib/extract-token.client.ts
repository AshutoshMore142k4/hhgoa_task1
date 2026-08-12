// Client-safe twin of extractToken() in lib/token.ts. That module imports node:crypto,
// so it can never be pulled into a client component — this copy carries the regex only.
// token.test.ts asserts the two agree, so drift fails the suite.
const TOKEN = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

export function extractToken(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const candidate = trimmed.match(/\/v\/([^\/\s?#]+)/)?.[1] ?? trimmed;
  return TOKEN.test(candidate) ? candidate : null;
}
