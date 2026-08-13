import { sign } from "@/lib/token";
import { ROLES, cleanTeam } from "@/lib/builderId";

// Deliberately NOT read at module scope. NEXT_PUBLIC_* vars are inlined into the bundle at
// build time — including in server code — so `const X = process.env.NEXT_PUBLIC_...` bakes
// in whatever value existed when `next build` ran and can never change afterward, even if
// you edit the env var on Vercel and just restart. Reading it inside the handler keeps it a
// genuine runtime value.
function verifyBaseUrl(): string | null {
  // VERIFY_BASE_URL is the server-only name and the one to set going forward; the
  // NEXT_PUBLIC_ name is still honoured so an existing deployment's setting keeps working.
  const configured = process.env.VERIFY_BASE_URL ?? process.env.NEXT_PUBLIC_VERIFY_BASE_URL;
  if (configured) return configured.trim().replace(/\/+$/, "");
  // Outside production, default to the local verify dev server. In production, an unset
  // origin must fail loudly rather than silently mint a card whose QR points at localhost.
  if (process.env.NODE_ENV !== "production") return "http://localhost:3001";
  return null;
}

export async function POST(request: Request) {
  const secret = process.env.HHGOA_SIGNING_SECRET;
  if (!secret) {
    return Response.json({ error: "signing secret not configured" }, { status: 500 });
  }

  const verifyBase = verifyBaseUrl();
  if (!verifyBase) {
    return Response.json(
      {
        error: "verify_base_url_not_configured",
        message: "VERIFY_BASE_URL is not set. QR codes cannot be generated in production without it.",
      },
      { status: 409 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }

  const b = body as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim().slice(0, 40) : "";
  const roleCode = typeof b.roleCode === "string" ? b.roleCode : "";
  // Optional. cleanTeam strips the "|" delimiter and clamps the length — the cap keeps the
  // QR at a version whose modules stay large enough to scan off a screen.
  const team = typeof b.team === "string" ? cleanTeam(b.team) : "";

  if (!name) {
    return Response.json({ error: "name is required" }, { status: 400 });
  }
  if (!ROLES.some((r) => r.code === roleCode)) {
    return Response.json({ error: "unknown role" }, { status: 400 });
  }

  // The issue date is server-assigned — a client-supplied date would be unsigned input
  // the holder could backdate.
  const date = new Date().toISOString().slice(0, 10);

  const token = sign({ name, roleCode, team, date }, secret);
  return Response.json({ token, url: `${verifyBase}/v/${token}` });
}
