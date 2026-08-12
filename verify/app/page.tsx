"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { extractToken } from "@/lib/extract-token.client";

export default function Home() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const token = extractToken(value);
    if (!token) {
      setError("That isn't a Builder ID link or token. Copy the whole verify link from the card's QR code.");
      return;
    }
    router.push(`/v/${token}`);
  }

  return (
    <main className="flex flex-1 flex-col items-center px-5 pt-8 pb-8 sm:pt-14">
      <div className="flex w-full max-w-md flex-1 flex-col">
        <Image
          src="/brand/logo-stacked.png"
          alt="Hacker House गोवा"
          width={479}
          height={418}
          priority
          className="mx-auto h-auto w-32 sm:w-40"
        />

        <p className="mt-6 text-center font-mono text-[10px] tracking-[0.32em] text-gold">
          LESS NOISE. MORE SIGNAL.
        </p>

        <h1 className="mt-3 text-center font-display text-6xl leading-[0.82] text-cream sm:text-7xl">
          VERIFY A
          <br />
          BUILDER ID
        </h1>

        <p className="mx-auto mt-5 max-w-xs text-center font-mono text-[13px] leading-relaxed text-cream/80">
          Every HH Goa 2026 Builder ID carries a QR code signed with the event key. Scan
          it or paste it here — a forged card cannot fake the signature.
        </p>

        <form onSubmit={onSubmit} className="mt-9" noValidate>
          <label
            htmlFor="token"
            className="block font-mono text-[10px] tracking-[0.28em] text-gold"
          >
            PASTE A VERIFY LINK OR TOKEN
          </label>
          <input
            id="token"
            name="token"
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="https://…/v/xxxxx.yyyyy"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "token-error" : undefined}
            className="mt-2 w-full border-2 border-cream/40 bg-deep-green px-4 py-3.5 font-mono text-sm text-cream outline-none placeholder:text-cream/35 focus:border-gold"
          />

          {error && (
            <p
              id="token-error"
              role="alert"
              className="mt-2 bg-pink px-3 py-2 font-mono text-[12px] leading-snug font-bold text-white"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            className="mt-4 w-full border-2 border-deep-green bg-gold px-4 py-3.5 font-mono text-sm font-bold tracking-[0.18em] text-card-green shadow-[5px_5px_0_0_var(--pink)] transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
          >
            VERIFY →
          </button>
        </form>

        <div className="my-7 flex items-center gap-3">
          <span className="h-px flex-1 bg-cream/25" />
          <span className="font-mono text-[10px] tracking-[0.3em] text-cream/50">OR</span>
          <span className="h-px flex-1 bg-cream/25" />
        </div>

        <Link
          href="/scan"
          className="block border-2 border-gold px-4 py-3.5 text-center font-mono text-sm font-bold tracking-[0.18em] text-gold shadow-[5px_5px_0_0_var(--pink)] transition-transform active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
        >
          SCAN QR CODE
        </Link>

        <footer className="mt-auto pt-12 text-center">
          <p className="font-display text-3xl text-gold">#FrameInGoa</p>
          <p className="mt-2 font-mono text-[10px] tracking-[0.28em] text-cream/70">
            GOA, INDIA · 28–31 OCT 2026
          </p>
          <p className="mt-1 font-mono text-[10px] tracking-[0.28em] text-cream/40">
            BUILD • SHIP • REPEAT
          </p>
        </footer>
      </div>
    </main>
  );
}
