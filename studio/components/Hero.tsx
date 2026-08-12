"use client";

import Image from "next/image";
import BeachScene from "./BeachScene";
import { scrollToSection, useHeroMotion } from "./useHeroMotion";

// Letters animate in individually. The word keeps a single accessible label on the
// parent and the spans are hidden from assistive tech, so it still reads as one word.
function Word({ text, start, className = "" }: { text: string; start: number; className?: string }) {
  return (
    <span className={`inline-flex ${className}`} aria-hidden>
      {[...text].map((char, i) => (
        <span key={i} className="letter" style={{ animationDelay: `${start + i * 45}ms` }}>
          {char}
        </span>
      ))}
    </span>
  );
}

// Fixed positions so the sparks don't jump between renders. Values are percentages.
const SPARKS = [
  { x: 12, y: 18, s: 15, d: 0 },
  { x: 84, y: 14, s: 11, d: 900 },
  { x: 22, y: 74, s: 10, d: 1800 },
  { x: 76, y: 68, s: 16, d: 600 },
  { x: 50, y: 8, s: 9, d: 2400 },
  { x: 91, y: 44, s: 12, d: 1400 },
  { x: 7, y: 48, s: 13, d: 2000 },
  { x: 64, y: 86, s: 9, d: 300 },
];

export default function Hero() {
  const ref = useHeroMotion<HTMLElement>();

  return (
    <section
      ref={ref}
      // Bottom padding reserves the horizon's band so the wordmark centres in the space
      // above it — the poster's composition, not floating over the sea.
      className="hero-layer grain relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-4 pb-[38svh] pt-20 text-center"
    >
      {/* ---- background, all decorative ---- */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        {/* Drifting colour fields. */}
        <div
          className="drift-a absolute -left-1/4 top-[-20%] h-[80vmax] w-[80vmax] rounded-full opacity-[0.22] blur-3xl"
          style={{ background: "radial-gradient(circle, #fbb802 0%, transparent 62%)" }}
        />
        <div
          className="drift-b absolute -right-1/4 bottom-[-25%] h-[70vmax] w-[70vmax] rounded-full opacity-[0.18] blur-3xl"
          style={{ background: "radial-gradient(circle, #ce0e4d 0%, transparent 62%)" }}
        />

        {/* Sun rays behind the wordmark. */}
        <div
          className="slow-spin absolute left-1/2 top-1/2 h-[120vmin] w-[120vmin] -translate-x-1/2 -translate-y-1/2 opacity-[0.10]"
          style={{
            background:
              "repeating-conic-gradient(from 0deg, #fee101 0deg 5deg, transparent 5deg 11deg)",
            borderRadius: "9999px",
            maskImage: "radial-gradient(circle, #000 30%, transparent 70%)",
            WebkitMaskImage: "radial-gradient(circle, #000 30%, transparent 70%)",
          }}
        />

        {/* Sparks, echoing the ✦ marks in the card artwork. */}
        {SPARKS.map((s, i) => (
          <span
            key={i}
            className="twinkle absolute text-site-yellow"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              fontSize: `${s.s}px`,
              animationDelay: `${s.d}ms`,
            }}
          >
            ✦
          </span>
        ))}

        {/* Goa horizon along the foot of the hero — the poster's own composition:
            wordmark up top, sun and sea below. */}
        <div className="absolute inset-x-0 bottom-0 h-[40svh] min-h-[240px]">
          <BeachScene />
        </div>
      </div>

      {/* ---- content ---- */}
      <p
        className="hero-fade letter mb-6 font-mono text-[10px] uppercase tracking-[0.42em] text-site-cream/70 sm:text-xs"
        style={{ animationDelay: "80ms" }}
      >
        Goa, India · 28–31 Oct 2026
      </p>

      <h1
        className="hero-wordmark relative flex flex-col items-center leading-[0.78]"
        aria-label="Hacker House Goa"
      >
        <Word
          text="HACKER"
          start={220}
          className="font-display text-[clamp(3rem,28vw,12rem)] font-black tracking-[0.01em] text-site-yellow"
        />

        {/* The badge sits in the seam between the two words, exactly as it does in the
            event's own stacked lockup, and hovers there. */}
        <span
          aria-hidden
          className="goa-parallax pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
        >
          <span className="goa-badge block">
            <Image
              src="/brand/goa-badge.png"
              alt=""
              width={201}
              height={200}
              priority
              className="h-auto w-[clamp(4.5rem,20vw,11.5rem)] drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
            />
          </span>
        </span>

        <Word
          text="HOUSE"
          start={520}
          className="font-display text-[clamp(3rem,28vw,12rem)] font-black tracking-[0.01em] text-site-yellow"
        />
      </h1>

      <p
        className="hero-fade letter mt-6 max-w-md font-mono text-sm leading-relaxed text-site-cream/85 sm:max-w-xl"
        style={{ animationDelay: "980ms" }}
      >
        Upload a photo. Get a branded Builder ID with a QR code anyone can verify. No login, no
        wait — it all happens in your browser.
      </p>

      <div
        className="hero-fade letter mt-7 flex flex-col items-center gap-3"
        style={{ animationDelay: "1120ms" }}
      >
        <button
          onClick={() => scrollToSection("#studio")}
          className="group rounded-full bg-site-yellow px-9 py-4 font-mono text-xs font-bold uppercase tracking-[0.22em] text-[#06571e] transition duration-300 hover:scale-[1.04] hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-site-cream active:scale-95"
        >
          Make my ID
          <span className="ml-2 inline-block transition-transform duration-300 group-hover:translate-y-0.5">
            ↓
          </span>
        </button>
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-site-cream/45">
          Less noise. More signal.
        </p>

        {/* Scroll cue sits in flow rather than pinned to the bottom, where it would land on
            the horizon's cream sand and disappear. */}
        <svg
          aria-hidden
          className="cue-bounce h-5 w-5 text-site-cream/50"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
        >
          <path d="M6 9l6 6 6-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </section>
  );
}
