"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { extractToken } from "@/lib/extract-token.client";

// BarcodeDetector ships in Chrome/Android but isn't in TypeScript's DOM lib yet.
type BarcodeDetectorCtor = new (options?: { formats?: string[] }) => {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
};

const FAILURES = {
  insecure:
    "The camera only opens over HTTPS (or on localhost). Open this page on its secure address, or paste the link instead.",
  unsupported:
    "This browser won't hand over the camera. Try Chrome or Safari, or paste the link instead.",
  denied:
    "Camera permission was denied. Allow camera access for this site in your browser settings, then reload this page.",
  missing: "No camera found on this device. Paste the verify link instead.",
  failed:
    "The camera didn't start. Close any other app using it, reload, or paste the link instead.",
} as const;

type Failure = keyof typeof FAILURES;

export default function ScanPage() {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let stream: MediaStream | null = null;
    let frame = 0;
    let stopped = false;

    const stop = () => {
      stopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
    };

    const start = async () => {
      if (!window.isSecureContext) return setFailure("insecure");
      if (!navigator.mediaDevices?.getUserMedia) return setFailure("unsupported");

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
      } catch (err) {
        const name = (err as DOMException)?.name;
        setFailure(
          name === "NotAllowedError" || name === "SecurityError"
            ? "denied"
            : name === "NotFoundError" || name === "DevicesNotFoundError"
              ? "missing"
              : "failed",
        );
        return;
      }

      // Unmounted while getUserMedia was still resolving — the stream is live, kill it.
      if (stopped) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        // Safari rejects play() if the tab backgrounds; frames resume when it returns.
      }
      if (stopped) return;

      const Detector = (globalThis as { BarcodeDetector?: BarcodeDetectorCtor })
        .BarcodeDetector;
      const detector = Detector ? new Detector({ formats: ["qr_code"] }) : null;
      const jsQR = detector ? null : (await import("jsqr")).default;
      if (stopped) return;

      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      // ponytail: decodes every animation frame at full sensor resolution. Throttle to
      // ~10fps or downscale the canvas if it drags on low-end phones.
      const tick = async () => {
        if (stopped) return;
        let raw: string | undefined;

        // A throw here must not kill the loop — detect() rejects on frames that aren't
        // ready yet, and some platforms expose BarcodeDetector but no working backend.
        try {
          if (detector) {
            raw = (await detector.detect(video))[0]?.rawValue;
          } else if (ctx && jsQR && video.videoWidth) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0);
            const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
            raw = jsQR(data, width, height, { inversionAttempts: "dontInvert" })?.data;
          }
        } catch {
          // try the next frame
        }
        if (stopped) return;

        if (raw) {
          const token = extractToken(raw);
          if (token) {
            stop();
            router.push(`/v/${token}`);
            return;
          }
          setHint("That QR code isn't a Builder ID. Aim at the code printed on the card.");
        }
        frame = requestAnimationFrame(() => void tick());
      };

      void tick();
    };

    // Anything start() throws past the getUserMedia guard — a BarcodeDetector constructor
    // that rejects the format, a jsqr chunk that won't load on venue wifi — would otherwise
    // be an unhandled rejection that leaves the camera on behind a scanner that never scans.
    start().catch(() => {
      stop();
      setFailure("failed");
    });
    return stop;
  }, [router]);

  return (
    <main className="flex flex-1 flex-col items-center px-5 pt-6 pb-8">
      <div className="flex w-full max-w-md flex-1 flex-col">
        <p className="text-center font-mono text-[10px] tracking-[0.32em] text-gold">
          LESS NOISE. MORE SIGNAL.
        </p>
        <h1 className="mt-2 text-center font-display text-5xl leading-[0.85] text-cream">
          SCAN THE CARD
        </h1>
        <p className="mx-auto mt-3 max-w-xs text-center font-mono text-[12px] leading-relaxed text-cream/80">
          Hold the Builder ID&apos;s QR code inside the frame.
        </p>

        {failure ? (
          <div className="mt-7 border-2 border-pink bg-deep-green p-5">
            <p className="font-mono text-[10px] tracking-[0.28em] text-gold">
              CAMERA UNAVAILABLE
            </p>
            <p className="mt-3 font-mono text-[13px] leading-relaxed text-cream">
              {FAILURES[failure]}
            </p>
          </div>
        ) : (
          <div className="relative mt-7 aspect-square w-full overflow-hidden border-2 border-gold bg-deep-green">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              aria-label="Live camera view"
              className="h-full w-full object-cover"
            />
            {/* viewfinder */}
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <span className="absolute top-4 left-4 h-9 w-9 border-t-4 border-l-4 border-gold" />
              <span className="absolute top-4 right-4 h-9 w-9 border-t-4 border-r-4 border-gold" />
              <span className="absolute bottom-4 left-4 h-9 w-9 border-b-4 border-l-4 border-gold" />
              <span className="absolute right-4 bottom-4 h-9 w-9 border-r-4 border-b-4 border-gold" />
              <span className="absolute inset-x-4 top-4 bottom-4 animate-[scanline_2.6s_ease-in-out_infinite]">
                <span className="block h-0.5 w-full bg-pink" />
              </span>
            </div>
          </div>
        )}

        <p
          role="status"
          className="mt-3 min-h-[2.5rem] text-center font-mono text-[12px] leading-snug text-web-yellow"
        >
          {hint}
        </p>

        <div className="mt-auto pt-8">
          <Link
            href="/"
            className="block border-2 border-cream/50 px-4 py-3.5 text-center font-mono text-sm font-bold tracking-[0.18em] text-cream"
          >
            ← PASTE A LINK INSTEAD
          </Link>
          <p className="mt-6 text-center font-mono text-[10px] tracking-[0.28em] text-cream/60">
            GOA, INDIA · 28–31 OCT 2026
          </p>
        </div>
      </div>
    </main>
  );
}
