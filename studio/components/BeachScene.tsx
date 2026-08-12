// Goa horizon for the hero, drawn inline so it scales to any width, animates, and needs
// no image asset. Palette is sampled from the event artwork.
//
// Layer order back-to-front: sky glow → hills → sun + rays → sea → reflection → waves
// → sand → beach furniture → shack → foreground palms.

const SEA = "#075c31";
const SEA_DEEP = "#064d29";
const HILL = "#0a7a42";
const SAND = "#fffbe8";
const SUN = "#fee101";
const PALM = "#0e6f3c";
const PALM_DARK = "#06571e";
const PINK = "#ce0e4d";

function Palm({
  x,
  y,
  scale = 1,
  flip = false,
  delay = 0,
}: {
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
  delay?: number;
}) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}
      className="palm-sway"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Trunk, leaning slightly. */}
      <path
        d="M0 0 C -4 -60 -10 -120 -26 -168"
        stroke={PALM_DARK}
        strokeWidth="9"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M0 0 C -4 -60 -10 -120 -26 -168"
        stroke={SUN}
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
        opacity="0.5"
      />
      {/* Fronds. */}
      <g transform="translate(-26 -168)">
        {[
          "M0 0 C -34 -20 -70 -16 -92 6 C -66 -4 -34 -2 0 0 Z",
          "M0 0 C -26 -34 -18 -66 6 -88 C -2 -58 -4 -26 0 0 Z",
          "M0 0 C 22 -32 56 -40 84 -26 C 54 -24 24 -14 0 0 Z",
          "M0 0 C 34 -8 66 6 80 32 C 56 12 28 4 0 0 Z",
          "M0 0 C -18 22 -18 52 2 74 C 6 46 8 20 0 0 Z",
          "M0 0 C -44 6 -70 26 -76 54 C -52 30 -26 12 0 0 Z",
        ].map((d, i) => (
          <path key={i} d={d} fill={PALM} stroke={PALM_DARK} strokeWidth="2.5" strokeLinejoin="round" />
        ))}
        <circle r="5" fill={PALM_DARK} />
      </g>
    </g>
  );
}

function Umbrella({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0 0 V -34" stroke={PALM_DARK} strokeWidth="3" strokeLinecap="round" />
      <path d="M-34 -34 A 34 24 0 0 1 34 -34 Z" fill={SAND} stroke={PALM_DARK} strokeWidth="2.5" />
      <path d="M-34 -34 A 34 24 0 0 1 -11 -34 Z" fill={SUN} stroke={PALM_DARK} strokeWidth="2.5" />
      <path d="M11 -34 A 34 24 0 0 1 34 -34 Z" fill={SUN} stroke={PALM_DARK} strokeWidth="2.5" />
    </g>
  );
}

function Lounger({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} stroke={PALM_DARK} strokeWidth="2.5" fill={PALM}>
      <path d="M0 0 L 40 0 L 44 -10 L 4 -10 Z" />
      <path d="M4 -10 L 22 -30 L 30 -26 L 12 -8 Z" />
      <path d="M6 0 V 6 M38 0 V 6" strokeLinecap="round" />
    </g>
  );
}

function Walker({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill="none" stroke={PALM_DARK} strokeWidth="2.5" strokeLinecap="round">
      <circle cx="0" cy="-34" r="5" fill={PALM_DARK} />
      <path d="M0 -29 V -12" />
      <path d="M0 -12 L -6 0 M0 -12 L 7 0" />
      <path d="M0 -25 L -7 -18 M0 -25 L 8 -19" />
    </g>
  );
}

export default function BeachScene() {
  return (
    <svg
      viewBox="0 0 1440 560"
      preserveAspectRatio="xMidYMax slice"
      className="h-full w-full"
      aria-hidden
      focusable="false"
    >
      {/* Warm glow around the sun. */}
      <defs>
        <radialGradient id="sunGlow">
          <stop offset="0%" stopColor={SUN} stopOpacity="0.30" />
          <stop offset="100%" stopColor={SUN} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="720" cy="250" r="260" fill="url(#sunGlow)" />

      {/* Distant hills. */}
      <path d="M0 250 C 120 196 250 200 360 248 L 360 262 L 0 262 Z" fill={HILL} opacity="0.55" />
      <path d="M1080 252 C 1190 196 1320 200 1440 246 L 1440 262 L 1080 262 Z" fill={HILL} opacity="0.55" />

      {/* Sun rays — long/short alternating, like the artwork's. */}
      <g className="ray-pulse" stroke={SUN} strokeWidth="4" strokeLinecap="round">
        {Array.from({ length: 17 }, (_, i) => {
          const a = Math.PI + (i / 16) * Math.PI;
          const inner = 108;
          const outer = i % 2 === 0 ? 172 : 142;
          return (
            <line
              key={i}
              x1={720 + Math.cos(a) * inner}
              y1={250 + Math.sin(a) * inner}
              x2={720 + Math.cos(a) * outer}
              y2={250 + Math.sin(a) * outer}
            />
          );
        })}
      </g>

      {/* Sun. */}
      <circle cx="720" cy="250" r="92" fill={SUN} />

      {/* Sea. */}
      <rect x="0" y="250" width="1440" height="150" fill={SEA} />
      <rect x="0" y="330" width="1440" height="70" fill={SEA_DEEP} opacity="0.45" />

      {/* Sun's reflection on the water. */}
      <g fill={SUN}>
        <ellipse cx="720" cy="272" rx="86" ry="7" />
        <ellipse cx="700" cy="292" rx="62" ry="5.5" opacity="0.92" />
        <ellipse cx="742" cy="310" rx="46" ry="5" opacity="0.8" />
        <ellipse cx="712" cy="328" rx="30" ry="4.5" opacity="0.66" />
        <ellipse cx="726" cy="346" rx="18" ry="4" opacity="0.5" />
      </g>

      {/* Drifting wave marks. */}
      <g className="wave-drift" stroke={SAND} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8">
        <path d="M60 300 q 18 -9 36 0 t 36 0" />
        <path d="M1180 292 q 18 -9 36 0 t 36 0" />
        <path d="M300 344 q 18 -9 36 0 t 36 0" />
        <path d="M980 350 q 18 -9 36 0 t 36 0" />
        <path d="M180 372 q 18 -9 36 0 t 36 0" />
        <path d="M1120 366 q 18 -9 36 0 t 36 0" />
      </g>

      {/* Boat. */}
      <g className="boat-drift">
        <path d="M300 286 L 372 286 L 362 300 L 310 300 Z" fill={SAND} stroke={PALM_DARK} strokeWidth="2.5" />
        <path d="M336 286 V 262" stroke={PALM_DARK} strokeWidth="2.5" strokeLinecap="round" />
      </g>

      {/* Shoreline + sand. */}
      <path
        d="M0 396 q 120 -16 240 0 t 240 0 t 240 0 t 240 0 t 240 0 t 240 0 V 560 H 0 Z"
        fill={SAND}
      />

      {/* Beach furniture. */}
      <Umbrella x={190} y={470} scale={1.05} />
      <Lounger x={220} y={478} scale={1.05} />
      <Umbrella x={430} y={488} scale={0.95} />
      <Lounger x={455} y={494} scale={0.95} />
      <Walker x={92} y={452} scale={1.1} />
      <Walker x={1330} y={468} scale={1.15} />

      {/* Beach shack. */}
      <g transform="translate(1010 400)">
        <path d="M-96 20 L 0 -26 L 96 20 Z" fill={PALM} stroke={PALM_DARK} strokeWidth="3" strokeLinejoin="round" />
        <rect x="-80" y="20" width="160" height="76" fill={SAND} stroke={PALM_DARK} strokeWidth="3" />
        <rect x="-62" y="36" width="86" height="42" fill={PALM_DARK} />
        <rect x="38" y="36" width="30" height="60" fill={PALM} stroke={PALM_DARK} strokeWidth="3" />
        <rect x="-70" y="-2" width="140" height="26" rx="4" fill={PINK} />
        <text
          x="0"
          y="16"
          textAnchor="middle"
          fill={SAND}
          fontSize="15"
          fontFamily="var(--font-victor-mono), monospace"
          letterSpacing="1.5"
        >
          GOA BEACH
        </text>
        {/* Surfboards leaning against the shack. */}
        <ellipse cx="-116" cy="62" rx="9" ry="36" fill={SAND} stroke={PALM_DARK} strokeWidth="2.5" transform="rotate(-9 -116 62)" />
        <ellipse cx="-98" cy="64" rx="9" ry="34" fill={SUN} stroke={PALM_DARK} strokeWidth="2.5" transform="rotate(6 -98 64)" />
      </g>

      {/* Foreground palms, framing the composition. */}
      <Palm x={110} y={560} scale={1.15} delay={0} />
      <Palm x={286} y={548} scale={0.78} delay={900} />
      <Palm x={1340} y={560} scale={1.2} flip delay={450} />
      <Palm x={1180} y={544} scale={0.8} flip delay={1350} />
    </svg>
  );
}
