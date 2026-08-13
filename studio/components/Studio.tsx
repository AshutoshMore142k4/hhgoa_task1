"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { archivoBlack, victorMono } from "@/app/fonts";
import { loadPhoto } from "@/lib/loadPhoto";
import { EFFECTS, EFFECT_LABELS, type Effect } from "@/lib/effects";
import { ROLES, TEAM_MAX, builderId as makeBuilderId, cleanTeam } from "@/lib/builderId";
import {
  IDENTITY,
  canvasToBlob,
  renderBack,
  renderFront,
  renderPfp,
  type CardFields,
  type Transform,
} from "@/lib/render";

type Mode = "card" | "pfp";

const CAPTION =
  "Just minted my Hacker House Goa 2026 Builder ID. 🌴\n\nGOA, INDIA · 28–31 OCT 2026\nLess noise. More signal.\n\n#FrameInGoa";

function useCanvasFonts() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const display = archivoBlack.style.fontFamily;
    const mono = victorMono.style.fontFamily;
    Promise.all([
      document.fonts.load(`74px ${display}`),
      document.fonts.load(`bold 34px ${mono}`),
      document.fonts.ready,
    ])
      .then(() => setReady(true))
      .catch(() => setReady(true)); // render with fallbacks rather than hanging
  }, []);
  return ready;
}

export default function Studio() {
  const [photo, setPhoto] = useState<ImageBitmap | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [loadingPhoto, setLoadingPhoto] = useState(false);

  const [name, setName] = useState("");
  const [roleCode, setRoleCode] = useState<string>(ROLES[0].code);
  const [team, setTeam] = useState("");
  const [effect, setEffect] = useState<Effect>("normal");
  const [mode, setMode] = useState<Mode>("card");
  const [transform, setTransform] = useState<Transform>(IDENTITY);

  const [verifyUrl, setVerifyUrl] = useState("https://hhgoa.com");
  const [signError, setSignError] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const frontRef = useRef<HTMLCanvasElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const pfpRef = useRef<HTMLCanvasElement>(null);
  const renderSeq = useRef(0);

  const fontsReady = useCanvasFonts();

  const role = ROLES.find((r) => r.code === roleCode) ?? ROLES[0];
  const displayName = name.trim() || "YOUR NAME";
  const builderId = makeBuilderId(displayName, roleCode);
  const cleanedTeam = cleanTeam(team);
  // A PFP export carries no QR at all, so a broken verify link only blocks card exports.
  const exportBlocked = mode === "card" && !!signError;

  const fields: CardFields = {
    name: displayName,
    role: role.label,
    team: cleanedTeam,
    builderId,
    verifyUrl,
  };

  // Debounced signing — the only network call in the app. A failure here means the QR baked
  // into an exported card would point nowhere real, so every failure path sets signError
  // rather than silently keeping a stale (possibly still-placeholder) verifyUrl.
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: displayName, roleCode, team: cleanedTeam }),
        });
        if (!res.ok) {
          const body: { error?: string; message?: string } | null = await res.json().catch(() => null);
          setSignError(
            body?.error === "verify_base_url_not_configured"
              ? "Verify URL not configured — QR codes on these cards will not work. Set VERIFY_BASE_URL on the studio project."
              : (body?.message ?? `Couldn't generate a verify link (HTTP ${res.status}).`)
          );
          return;
        }
        const json = await res.json();
        if (json.url) {
          setVerifyUrl(json.url);
          setSignError(null);
        }
      } catch {
        setSignError("Couldn't reach the signing server. Check your connection and try again.");
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [displayName, roleCode, cleanedTeam]);

  // Re-render whenever anything visual changes. A sequence guard drops stale async renders.
  useEffect(() => {
    if (!fontsReady) return;
    const seq = ++renderSeq.current;
    const fonts = { display: archivoBlack.style.fontFamily, mono: victorMono.style.fontFamily };

    (async () => {
      if (mode === "card") {
        if (frontRef.current) await renderFront(frontRef.current, photo, fields, effect, transform, fonts);
        if (seq !== renderSeq.current) return;
        if (backRef.current) await renderBack(backRef.current, fields, fonts);
      } else if (pfpRef.current) {
        await renderPfp(pfpRef.current, photo, effect, transform, fonts);
      }
    })().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo, effect, transform, mode, fontsReady, displayName, role.label, builderId, cleanedTeam, verifyUrl]);

  const onFile = useCallback(async (file: File | undefined) => {
    if (!file) return;
    setLoadingPhoto(true);
    setPhotoError(null);
    try {
      const bitmap = await loadPhoto(file);
      setPhoto(bitmap);
      setTransform(IDENTITY);
    } catch {
      setPhotoError("Couldn't read that image. Try a JPG, PNG, WEBP or HEIC.");
    } finally {
      setLoadingPhoto(false);
    }
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const activeCanvas = () => (mode === "pfp" ? pfpRef.current : flipped ? backRef.current : frontRef.current);

  const filename = () =>
    mode === "pfp"
      ? `hhgoa-pfp-${builderId}.png`
      : `hhgoa-${flipped ? "back" : "front"}-${builderId}.png`;

  const download = async () => {
    const canvas = activeCanvas();
    if (!canvas) return;
    setBusy(true);
    try {
      const blob = await canvasToBlob(canvas);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename();
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    const canvas = activeCanvas();
    if (!canvas) return;
    setBusy(true);
    try {
      const blob = await canvasToBlob(canvas);
      const file = new File([blob], filename(), { type: "image/png" });

      // Mobile: hand the real PNG to the OS share sheet so X attaches the actual image.
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: CAPTION });
        return;
      }

      // Desktop: X's web intent can't attach an image, so download it and prefill the tweet.
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename();
      a.click();
      URL.revokeObjectURL(url);

      const intent = new URL("https://x.com/intent/tweet");
      intent.searchParams.set("text", CAPTION);
      intent.searchParams.set("url", verifyUrl);
      window.open(intent.toString(), "_blank", "noopener,noreferrer");
      showToast("Image downloaded — drag it into the tweet.");
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") showToast("Share failed — try Download instead.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="studio" className="mx-auto w-full max-w-6xl px-4 pb-24 pt-4">
      {/* Columns are sized close to their contents and centred, rather than letting a 1fr
          column stretch to 708px around a 500px card and read as accidental dead space. */}
      <div className="grid justify-center gap-10 lg:grid-cols-[minmax(0,520px)_minmax(320px,400px)] lg:gap-14">
        <Preview
          mode={mode}
          flipped={flipped}
          setFlipped={setFlipped}
          frontRef={frontRef}
          backRef={backRef}
          pfpRef={pfpRef}
          photo={photo}
          transform={transform}
          setTransform={setTransform}
          onFile={onFile}
          loadingPhoto={loadingPhoto}
        />

        <div className="flex flex-col gap-6">
          <ModeTabs mode={mode} setMode={setMode} />

          <UploadBox onFile={onFile} hasPhoto={!!photo} loading={loadingPhoto} error={photoError} />

          <Field label="Full name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ashutosh More"
              maxLength={40}
              className="w-full rounded-lg border-2 border-cream/30 bg-black/20 px-4 py-3 text-site-cream outline-none focus:border-gold"
            />
          </Field>

          {mode === "card" && (
            <>
              <Field label="Stack / role">
                <select
                  value={roleCode}
                  onChange={(e) => setRoleCode(e.target.value)}
                  className="w-full rounded-lg border-2 border-cream/30 bg-black/20 px-4 py-3 text-site-cream outline-none focus:border-gold"
                >
                  {ROLES.map((r) => (
                    <option key={r.code} value={r.code} className="bg-[#0b3d22]">
                      {r.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Team name">
                <input
                  value={team}
                  onChange={(e) => setTeam(e.target.value)}
                  placeholder="Build Ship Repeat"
                  maxLength={TEAM_MAX}
                  className="w-full rounded-lg border-2 border-cream/30 bg-black/20 px-4 py-3 text-site-cream outline-none focus:border-gold"
                />
                <p className="mt-1 text-[11px] text-site-cream/55">
                  Optional — shows on the card and on the verify page. Leave blank for{" "}
                  <span className="text-site-cream/75">Solo Builder</span>.
                </p>
              </Field>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <Readout label="Builder ID" value={builderId} />
                <Readout label="Team" value={cleanedTeam || "Solo builder"} />
              </div>

              {/* PFP exports carry no QR (renderPfp never receives verifyUrl), so this
                  banner — and the export-button lockout below — are scoped to card mode
                  only. A broken verify link shouldn't block a PFP download. */}
              {signError ? (
                <div
                  role="alert"
                  className="rounded-lg border-2 border-amber-400 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-200"
                >
                  <p className="font-bold uppercase tracking-wider text-amber-300">Verify link unavailable</p>
                  <p className="mt-1">{signError}</p>
                </div>
              ) : (
                <a
                  href={verifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-mt-2 text-center text-[11px] uppercase tracking-widest text-site-cream/60 underline-offset-4 hover:text-gold hover:underline"
                >
                  Test this QR ↗
                </a>
              )}
            </>
          )}

          <Field label="Photo effect">
            <div className="grid grid-cols-4 gap-2">
              {EFFECTS.map((e) => (
                <button
                  key={e}
                  onClick={() => setEffect(e)}
                  aria-pressed={effect === e}
                  className={`rounded-lg border-2 px-2 py-2.5 text-[11px] uppercase tracking-wider transition ${
                    effect === e
                      ? "border-gold bg-gold text-[#06571e]"
                      : "border-cream/30 text-site-cream hover:border-gold/60"
                  }`}
                >
                  {EFFECT_LABELS[e]}
                </button>
              ))}
            </div>
          </Field>

          {photo && (
            <Field label="Zoom">
              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={transform.scale}
                onChange={(e) => setTransform((t) => ({ ...t, scale: Number(e.target.value) }))}
                className="w-full accent-[#fbb802]"
              />
              <p className="mt-1 text-[11px] text-site-cream/60">
                Drag the photo in the preview to reposition it.
              </p>
            </Field>
          )}

          <div className="flex flex-col gap-3">
            <button
              onClick={share}
              disabled={busy || exportBlocked}
              className="rounded-xl bg-site-yellow px-6 py-4 text-sm font-bold uppercase tracking-widest text-[#06571e] transition hover:brightness-110 disabled:opacity-50"
            >
              Share to X
            </button>
            <button
              onClick={download}
              disabled={busy || exportBlocked}
              className="rounded-xl border-2 border-site-yellow px-6 py-4 text-sm font-bold uppercase tracking-widest text-site-yellow transition hover:bg-site-yellow/10 disabled:opacity-50"
            >
              Download PNG
            </button>
            {mode === "card" && (
              <button
                onClick={() => setFlipped((f) => !f)}
                className="min-h-11 px-4 py-3 text-xs uppercase tracking-widest text-site-cream/70 underline-offset-4 hover:underline"
              >
                {flipped ? "Showing back — flip to front" : "Showing front — flip to back"}
              </button>
            )}
          </div>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#06571e] px-6 py-3 text-sm text-site-cream shadow-xl ring-2 ring-gold"
        >
          {toast}
        </div>
      )}
    </section>
  );
}

function ModeTabs({ mode, setMode }: { mode: Mode; setMode: (m: Mode) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 rounded-xl border-2 border-cream/25 p-1.5">
      {(
        [
          ["card", "Builder ID"],
          ["pfp", "PFP Frame"],
        ] as const
      ).map(([value, label]) => (
        <button
          key={value}
          onClick={() => setMode(value)}
          aria-pressed={mode === value}
          className={`rounded-lg px-4 py-2.5 text-xs font-bold uppercase tracking-widest transition ${
            mode === value ? "bg-site-yellow text-[#06571e]" : "text-site-cream hover:bg-white/5"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] uppercase tracking-[0.2em] text-site-cream/70">{label}</span>
      {children}
    </label>
  );
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-cream/20 bg-black/20 px-3 py-2">
      <div className="text-[10px] uppercase tracking-[0.15em] text-site-cream/50">{label}</div>
      <div className="mt-0.5 truncate text-site-yellow" title={value}>
        {value}
      </div>
    </div>
  );
}

function UploadBox({
  onFile,
  hasPhoto,
  loading,
  error,
}: {
  onFile: (f: File | undefined) => void;
  hasPhoto: boolean;
  loading: boolean;
  error: string | null;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onFile(e.dataTransfer.files[0]);
        }}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
          dragging ? "border-gold bg-gold/10" : "border-cream/35 hover:border-gold/70"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*,.heic,.heif"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <p className="text-sm text-site-cream">
          {loading ? "Reading photo…" : hasPhoto ? "Change photo" : "Drop a photo or tap to upload"}
        </p>
        <p className="mt-1 text-[11px] text-site-cream/55">JPG · PNG · WEBP · HEIC</p>
      </div>
      {error && <p className="mt-2 text-xs text-[#ff9db5]">{error}</p>}
    </div>
  );
}

function Preview({
  mode,
  flipped,
  setFlipped,
  frontRef,
  backRef,
  pfpRef,
  photo,
  transform,
  setTransform,
  onFile,
  loadingPhoto,
}: {
  mode: Mode;
  flipped: boolean;
  setFlipped: (f: boolean) => void;
  frontRef: React.RefObject<HTMLCanvasElement | null>;
  backRef: React.RefObject<HTMLCanvasElement | null>;
  pfpRef: React.RefObject<HTMLCanvasElement | null>;
  photo: ImageBitmap | null;
  transform: Transform;
  setTransform: React.Dispatch<React.SetStateAction<Transform>>;
  onFile: (f: File | undefined) => void;
  loadingPhoto: boolean;
}) {
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null);
  const [dropping, setDropping] = useState(false);
  // Drives data-interacting, which pauses the idle drift while the card is being handled.
  const [dragging, setDragging] = useState(false);

  // Pointer drag repositions the photo inside its window. Deltas are scaled from
  // displayed pixels to the canvas's native 1024-wide coordinate space.
  const onPointerDown = (e: React.PointerEvent) => {
    if (!photo) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    setDragging(true);
    drag.current = { x: e.clientX, y: e.clientY, ox: transform.offsetX, oy: transform.offsetY, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const ratio = 1024 / rect.width;
    const dx = (e.clientX - d.x) * ratio;
    const dy = (e.clientY - d.y) * ratio;
    if (Math.hypot(dx, dy) > 3) d.moved = true;
    setTransform((t) => ({ ...t, offsetX: d.ox + dx, offsetY: d.oy + dy }));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (d && !d.moved && mode === "card") setFlipped(!flipped);
    (e.target as Element).releasePointerCapture?.(e.pointerId);
  };

  const onWheel = (e: React.WheelEvent) => {
    if (!photo) return;
    setTransform((t) => ({ ...t, scale: Math.min(3, Math.max(1, t.scale - e.deltaY * 0.0015)) }));
  };

  return (
    <div
      className="card-scene relative self-start lg:sticky lg:top-20"
      onDragOver={(e) => {
        e.preventDefault();
        setDropping(true);
      }}
      onDragLeave={() => setDropping(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDropping(false);
        onFile(e.dataTransfer.files[0]);
      }}
    >
      {/* Soft stage glow so the space around the card reads as deliberate. */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[85%] w-[85%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-50 blur-3xl"
        style={{ background: "radial-gradient(circle, #fbb802 0%, transparent 68%)" }}
      />

      {/* Idle drift lives here, not on .card-3d — that element's transform is set inline
          by React for the flip and an animation on it would fight that. */}
      <div className="card-float" data-interacting={dragging ? "true" : "false"}>
        <div
          className="card-3d relative mx-auto w-full max-w-[500px] touch-none select-none"
          style={{
            aspectRatio: mode === "pfp" ? "1 / 1" : "1024 / 1536",
            transform: mode === "card" && flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            transition: "transform 0.7s cubic-bezier(0.16, 1, 0.3, 1)",
            cursor: photo ? "grab" : "pointer",
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
        >
          <canvas
            ref={frontRef}
            className="card-face absolute inset-0 h-full w-full rounded-xl shadow-2xl"
            style={{ display: mode === "card" ? "block" : "none" }}
          />
          <canvas
            ref={backRef}
            className="card-face card-face-back absolute inset-0 h-full w-full rounded-xl shadow-2xl"
            style={{ display: mode === "card" ? "block" : "none" }}
          />
          <canvas
            ref={pfpRef}
            className="absolute inset-0 h-full w-full rounded-full shadow-2xl"
            style={{ display: mode === "pfp" ? "block" : "none" }}
          />
        </div>
      </div>

      <p className="mt-4 text-center text-[11px] uppercase tracking-[0.2em] text-site-cream/55">
        {loadingPhoto
          ? "Reading photo…"
          : photo
            ? mode === "card"
              ? "Drag photo to reposition · tap card to flip"
              : "Drag photo to reposition · scroll to zoom"
            : "Upload a photo to begin"}
      </p>

      {dropping && (
        <div className="pointer-events-none absolute inset-0 rounded-xl border-4 border-dashed border-gold bg-gold/10" />
      )}
    </div>
  );
}
