import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { verify, type CardData } from "@/lib/token";

// Three outcomes, not two: a missing secret must never render as "invalid", which would
// accuse a legitimate card of being forged.
type Result =
  | { state: "valid"; data: CardData }
  | { state: "invalid" }
  | { state: "unconfigured" };

function check(token: string): Result {
  const secret = process.env.HHGOA_SIGNING_SECRET;
  if (!secret) return { state: "unconfigured" };
  const result = verify(token, secret);
  return result.valid ? { state: "valid", data: result.data } : { state: "invalid" };
}

const LABEL = "font-bold uppercase tracking-[0.25em] text-[0.6rem] sm:text-xs";

function Logo() {
  return (
    <Image
      src="/brand/logo-stacked.png"
      alt="Hacker House Goa"
      width={479}
      height={418}
      priority
      className="h-16 w-auto sm:h-20"
    />
  );
}

function Shell({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <main className={`flex min-h-screen flex-1 flex-col items-center px-4 py-8 font-mono sm:py-14 ${className}`}>
      {children}
    </main>
  );
}

function Field({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="border-t-2 border-[#F9E4C1]/25 pt-3">
      <dt className={`${LABEL} text-[#FBB802]`}>{label}</dt>
      <dd className={`mt-1 break-words text-[#F9E4C1] ${big ? "text-lg sm:text-xl" : "text-base"}`}>{value}</dd>
    </div>
  );
}

function TryAnother({ className }: { className: string }) {
  return (
    <Link
      href="/"
      className={`${LABEL} mt-8 inline-block border-2 px-5 py-3 no-underline ${className}`}
    >
      Verify another ID →
    </Link>
  );
}

export default async function Page(props: PageProps<"/v/[token]">) {
  const { token } = await props.params;
  const result = check(token);

  if (result.state === "unconfigured") {
    return (
      <Shell className="bg-[#12231A] text-[#F9E4C1]">
        <Logo />
        <section className="mt-8 w-full max-w-md border-4 border-[#F9E4C1]/40 p-6 sm:p-8">
          <p className={`${LABEL} text-[#F9E4C1]/70`}>Status</p>
          <h1 className="mt-2 font-display text-4xl leading-none sm:text-5xl">
            Verification unavailable
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#F9E4C1]/80">
            This verifier is missing its signing key, so it cannot check this Builder ID right
            now. This is <strong>not</strong> a judgement on the card — it has been neither
            verified nor rejected. Try again shortly, or ask an organiser at the desk.
          </p>
          <TryAnother className="border-[#F9E4C1]/50 text-[#F9E4C1]" />
        </section>
      </Shell>
    );
  }

  if (result.state === "invalid") {
    return (
      <Shell className="bg-[#1A0409] text-[#F9E4C1]">
        <Logo />
        <section className="mt-8 w-full max-w-md border-4 border-[#CE0E4D] shadow-[8px_8px_0_0_#CE0E4D]">
          <p className={`${LABEL} bg-[#CE0E4D] px-4 py-3 text-center text-[#F9E4C1]`}>
            ✕ Not verified
          </p>
          <div className="p-6 sm:p-8">
            <h1 className="font-display text-5xl leading-none sm:text-6xl">
              Not verified
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#F9E4C1]/85">
              This Builder ID could not be verified. It may have been altered or was not issued
              by Hacker House Goa.
            </p>
            {/* A HHGOA_SIGNING_SECRET mismatch between the two deployed projects produces
                this exact same "invalid" outcome for every genuine card — indistinguishable
                from an actual forgery to a visitor, so name the likely operator cause. */}
            <p className="mt-3 text-xs leading-relaxed text-[#F9E4C1]/45">
              Just deployed? Check that both projects share the same HHGOA_SIGNING_SECRET.
            </p>
            <TryAnother className="border-[#CE0E4D] text-[#F9E4C1]" />
          </div>
        </section>
      </Shell>
    );
  }

  const { name, team, role, builderId, date } = result.data;

  return (
    <Shell className="bg-[#06571E]">
      <Logo />
      <p className={`${LABEL} mt-4 text-[#FBB802]`}>Less noise. More signal.</p>

      <section className="mt-6 w-full max-w-md border-4 border-[#F9E4C1] bg-[#06571E] shadow-[8px_8px_0_0_#FBB802]">
        <p className={`${LABEL} flex items-center justify-center gap-2 bg-[#F9E4C1] px-4 py-3 text-[#06571E]`}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
            <path
              d="M4 12.5l5.5 5.5L20 6"
              fill="none"
              stroke="#06571E"
              strokeWidth="4"
              strokeLinecap="square"
            />
          </svg>
          Verified builder
        </p>

        <div className="p-6 sm:p-8">
          <h1 className="font-display text-5xl leading-[0.95] text-[#F9E4C1] sm:text-6xl">
            {name}
          </h1>

          <dl className="mt-6 flex flex-col gap-4">
            <Field label="Team" value={team} big />
            <Field label="Stack" value={role} />
            <Field label="Builder ID" value={builderId} />
            <Field label="Issued" value={date} />
          </dl>

          <p className={`${LABEL} mt-6 border-t-2 border-[#F9E4C1]/25 pt-4 text-[#FBB802]`}>
            Goa, India · 28–31 Oct 2026
          </p>
          <p className={`${LABEL} mt-2 text-[#F9E4C1]/60`}>Build • Ship • Repeat · #FrameInGoa</p>

          <TryAnother className="border-[#FBB802] text-[#FBB802]" />
        </div>
      </section>
    </Shell>
  );
}

export async function generateMetadata(props: PageProps<"/v/[token]">): Promise<Metadata> {
  const { token } = await props.params;
  const result = check(token);

  const title =
    result.state === "valid"
      ? `${result.data.name} — Verified Builder · Hacker House Goa 2026`
      : "Builder ID verification · Hacker House Goa 2026";
  const description =
    result.state === "valid"
      ? `${result.data.name} — ${result.data.role}, team ${result.data.team}. Builder ID ${result.data.builderId}, issued by Hacker House Goa 2026.`
      : "Check whether a Builder ID card was issued by Hacker House Goa 2026.";

  // Verification results carry a person's name; keep them out of search results.
  return { title, description, robots: { index: false, follow: false } };
}
