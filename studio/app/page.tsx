import Studio from "@/components/Studio";
import Hero from "@/components/Hero";
import Reveal from "@/components/Reveal";

const TICKER = ["BUILD", "SHIP", "REPEAT", "#FRAMEINGOA", "LESS NOISE", "MORE SIGNAL"];

export default function Home() {
  return (
    <main className="flex-1">
      <header className="absolute inset-x-0 top-0 z-30 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-site-cream/70">
          2:47 PM Studio
        </span>
        <a
          href="https://hhgoa.com"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-full bg-site-yellow px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-[#06571e] transition hover:scale-105 hover:brightness-110"
        >
          hhgoa.com
        </a>
      </header>

      <Hero />

      {/* Ticker doubles as the seam between the hero and the tool. */}
      <div className="relative z-10 overflow-hidden border-y-2 border-site-yellow/30 bg-black/20 py-3">
        <div className="marquee-track flex w-max gap-8 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.3em] text-site-yellow">
          {[...TICKER, ...TICKER, ...TICKER, ...TICKER].map((word, i) => (
            <span key={i} className="flex items-center gap-8">
              {word}
              <span aria-hidden className="text-site-cream/40">
                ●
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 pb-10 pt-16 text-center sm:pt-24">
        <Reveal>
          <p className="font-mono text-[10px] uppercase tracking-[0.42em] text-site-yellow/80">
            01 — Build your pass
          </p>
          <h2 className="mt-4 font-display text-4xl leading-none text-site-cream sm:text-6xl">
            BUILDER ID STUDIO
          </h2>
          <p className="mx-auto mt-5 max-w-lg font-mono text-sm leading-relaxed text-site-cream/70">
            Drop in a photo, pick your stack, and the pass builds itself — QR, barcode and all.
          </p>
        </Reveal>
      </div>

      <Studio />

      <footer className="border-t border-site-cream/15 px-4 py-10 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-site-cream/55">
        <p>GOA, INDIA · 28–31 OCT 2026</p>
        <p className="mt-2 text-site-yellow">#FrameInGoa</p>
      </footer>
    </main>
  );
}
