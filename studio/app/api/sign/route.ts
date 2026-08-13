import { sign } from "@/lib/token";
import { ROLES, cleanTeam } from "@/lib/builderId";

const VERIFY_BASE = process.env.NEXT_PUBLIC_VERIFY_BASE_URL ?? "http://localhost:3001";

export async function POST(request: Request) {
  const secret = process.env.HHGOA_SIGNING_SECRET;
  if (!secret) {
    return Response.json({ error: "signing secret not configured" }, { status: 500 });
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
  return Response.json({ token, url: `${VERIFY_BASE}/v/${token}` });
}
