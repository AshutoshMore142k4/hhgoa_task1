// Goa horizon for the hero, drawn inline so it scales to any width, animates, and needs
// no image asset. Palette is sampled from the event artwork.
//
// ---------------------------------------------------------------------------------------
// CROP BUDGET — read before moving anything.
//
// The scene renders with preserveAspectRatio="xMidYMax slice", so it is always cropped.
// Measured against the real container (h-[44svh]):
//
//   1440x900 → scale 0.9896, only y 220..620 survives (the top 220 units are cut)
//    375x812 → scale 0.5758, only x 394..1045 survives (the centre 45% of the width)
//
// Therefore:
//   1. Nothing meaningful may sit above y=220. Sky above that is expendable.
//   2. The centre band x 394..1045 must carry the composition on its own.
//
// An earlier version put the sun at y=250 with rays reaching y=78; the entire sun and all
// its rays were cropped away, leaving orphaned reflection ellipses under the hero's CTA.
// ---------------------------------------------------------------------------------------
//
// ANIMATION RULE — a CSS `transform` OVERRIDES the SVG `transform` presentation attribute.
// Putting both on one <g> silently discards the placement: an earlier version did exactly
// that and all four palms collapsed to the origin and vanished. So placement always goes on
// an OUTER <g transform="..."> and motion always goes on an INNER <g className="...">.

const SEA = "#075c31";
const SEA_DEEP = "#064d29";
const HILL = "#0a7a42";
const HILL_FAR = "#0c8a4a";
const SAND = "#fffbe8";
const SUN = "#fee101";
const PALM = "#0e6f3c";
const PALM_DARK = "#06571e";
const PINK = "#ce0e4d";
const TERRACOTTA = "#d4682e";
const TERRACOTTA_DARK = "#b4541f";
const WALL = "#fffbe8";
const WALL_BACK = "#eadfbe";

const HORIZON = 400;
const SHORE = 472;

/** Placement on the outer node, motion on the inner one. See ANIMATION RULE above. */
function Sway({
  x,
  y,
  scale = 1,
  flip = false,
  delay = 0,
  className,
  children,
}: {
  x: number;
  y: number;
  scale?: number;
  flip?: boolean;
  delay?: number;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      <g className={className} style={{ animationDelay: `${delay}ms` }}>
        {children}
      </g>
    </g>
  );
}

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
    <Sway x={x} y={y} scale={scale} flip={flip} delay={delay} className="palm-sway">
      <path d="M0 0 C -4 -60 -10 -120 -26 -168" stroke={PALM_DARK} strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M0 0 C -4 -60 -10 -120 -26 -168" stroke={SUN} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.45" />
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
    </Sway>
  );
}

/** Goan house: tiled roof, shuttered windows, optional balcony. `back` mutes it for depth. */
function House({
  x,
  y,
  w = 120,
  h = 78,
  back = false,
  windows = 2,
  glowDelay,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  back?: boolean;
  windows?: number;
  glowDelay?: number;
}) {
  const wall = back ? WALL_BACK : WALL;
  const roof = back ? TERRACOTTA_DARK : TERRACOTTA;
  const stroke = PALM_DARK;
  const sw = back ? 2 : 3;
  const winW = 18;
  const gap = w / (windows + 1);

  return (
    <g transform={`translate(${x} ${y})`} opacity={back ? 0.75 : 1}>
      <rect x={-w / 2} y={-h} width={w} height={h} fill={wall} stroke={stroke} strokeWidth={sw} />
      {/* Tiled roof with an overhang, plus ridge lines. */}
      <path
        d={`M${-w / 2 - 12} ${-h} L 0 ${-h - 34} L ${w / 2 + 12} ${-h} Z`}
        fill={roof}
        stroke={stroke}
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      {!back && (
        <g stroke={TERRACOTTA_DARK} strokeWidth="1.5" opacity="0.7">
          <path d={`M${-w / 4 - 6} ${-h - 17} L ${-w / 4 + 6} ${-h}`} />
          <path d={`M0 ${-h - 30} L 0 ${-h}`} />
          <path d={`M${w / 4 + 6} ${-h - 17} L ${w / 4 - 6} ${-h}`} />
        </g>
      )}
      {Array.from({ length: windows }, (_, i) => (
        <g key={i} transform={`translate(${-w / 2 + gap * (i + 1)} ${-h + 22})`}>
          <rect
            className={glowDelay !== undefined ? "window-glow" : undefined}
            style={glowDelay !== undefined ? { animationDelay: `${glowDelay + i * 700}ms` } : undefined}
            x={-winW / 2}
            y="0"
            width={winW}
            height="22"
            fill={back ? PALM_DARK : SUN}
            stroke={stroke}
            strokeWidth="2"
          />
          <path d={`M0 0 V 22`} stroke={stroke} strokeWidth="1.5" />
        </g>
      ))}
      {!back && <rect x={-9} y={-30} width="18" height="30" fill={PALM} stroke={stroke} strokeWidth="2.5" />}
    </g>
  );
}

/** Church bell-tower — the silhouette that makes the skyline read as Goa. */
function Church({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-30" y="-104" width="60" height="104" fill={WALL} stroke={PALM_DARK} strokeWidth="3" />
      <path d="M-38 -104 L 0 -140 L 38 -104 Z" fill={TERRACOTTA} stroke={PALM_DARK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M0 -140 V -158 M-8 -150 H 8" stroke={PALM_DARK} strokeWidth="4" strokeLinecap="round" />
      <path d="M-12 -84 a 12 14 0 0 1 24 0 v 22 h -24 Z" fill={PALM_DARK} />
      <circle cx="0" cy="-72" r="5" fill={SUN} />
      <rect x="-11" y="-34" width="22" height="34" fill={PALM} stroke={PALM_DARK} strokeWidth="2.5" />
    </g>
  );
}

function Umbrella({ x, y, scale = 1, flip = false }: { x: number; y: number; scale?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}>
      <path d="M0 0 V -36" stroke={PALM_DARK} strokeWidth="3" strokeLinecap="round" />
      <path d="M-34 -36 A 34 26 0 0 1 34 -36 Z" fill={SAND} stroke={PALM_DARK} strokeWidth="2.5" />
      <path d="M-34 -36 A 34 26 0 0 1 -11 -36 Z" fill={SUN} stroke={PALM_DARK} strokeWidth="2.5" />
      <path d="M11 -36 A 34 26 0 0 1 34 -36 Z" fill={SUN} stroke={PALM_DARK} strokeWidth="2.5" />
    </g>
  );
}

/** Reclining sun-lounger. The earlier version's seat-back angle made it read as a piano. */
function Lounger({ x, y, scale = 1, flip = false }: { x: number; y: number; scale?: number; flip?: boolean }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}
      stroke={PALM_DARK}
      strokeWidth="2.5"
      strokeLinejoin="round"
    >
      {/* Flat bed. */}
      <path d="M-2 -12 L 46 -12 L 44 -6 L 0 -6 Z" fill={PALM} />
      {/* Reclined back, leaning away at a shallow angle. */}
      <path d="M-2 -12 L -22 -30 L -16 -34 L 4 -15 Z" fill={PALM} />
      {/* Legs. */}
      <path d="M4 -6 L 2 2 M40 -6 L 42 2" strokeLinecap="round" fill="none" />
    </g>
  );
}

function Walker({ x, y, scale = 1, flip = false }: { x: number; y: number; scale?: number; flip?: boolean }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`}
      fill="none"
      stroke={PALM_DARK}
      strokeWidth="2.5"
      strokeLinecap="round"
    >
      <circle cx="0" cy="-34" r="5" fill={PALM_DARK} />
      <path d="M0 -29 V -12" />
      <path d="M0 -12 L -6 0 M0 -12 L 7 0" />
      <path d="M0 -25 L -7 -18 M0 -25 L 8 -19" />
    </g>
  );
}

/** Pink Vespa — lifted straight from the card artwork; the most Goa object available. */
function Vespa() {
  return (
    <g>
      <path d="M-26 -8 q 4 -22 22 -22 l 10 0 q 10 0 12 10 l 4 14 q 2 8 -6 8 l -36 0 q -8 0 -6 -10 Z" fill={PINK} stroke={PALM_DARK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M-16 -30 q 10 -12 22 -12" stroke={PALM_DARK} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M6 -42 l 14 4" stroke={PALM_DARK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="-20" cy="0" r="8" fill={SAND} stroke={PALM_DARK} strokeWidth="2.5" />
      <circle cx="16" cy="0" r="8" fill={SAND} stroke={PALM_DARK} strokeWidth="2.5" />
    </g>
  );
}

function Boat({ scale = 1 }: { scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      <path d="M0 0 L 72 0 L 62 14 L 10 14 Z" fill={SAND} stroke={PALM_DARK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M36 0 V -24" stroke={PALM_DARK} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M38 -22 L 58 -4 L 38 -4 Z" fill={SUN} stroke={PALM_DARK} strokeWidth="2" />
    </g>
  );
}

function Birds({ x, y, scale = 1, delay = 0 }: { x: number; y: number; scale?: number; delay?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="bird-fly" style={{ animationDelay: `${delay}ms` }}>
        <g fill="none" stroke={PALM_DARK} strokeWidth="2.5" strokeLinecap="round" opacity="0.5">
          <path d="M0 0 q 7 -7 14 0 M14 0 q 7 -7 14 0" />
          <path d="M26 16 q 6 -6 12 0 M38 16 q 6 -6 12 0" />
          <path d="M-16 20 q 5 -5 10 0 M-6 20 q 5 -5 10 0" />
        </g>
      </g>
    </g>
  );
}

export default function BeachScene() {
  return (
    <svg
      viewBox="0 0 1440 620"
      preserveAspectRatio="xMidYMax slice"
      className="h-full w-full"
      aria-hidden
      focusable="false"
    >
      <defs>
        <radialGradient id="sunGlow">
          <stop offset="0%" stopColor={SUN} stopOpacity="0.34" />
          <stop offset="100%" stopColor={SUN} stopOpacity="0" />
        </radialGradient>
        {/* Clips the sun and its glow to the sky so it reads as sitting ON the horizon. */}
        <clipPath id="skyClip">
          <rect x="0" y="0" width="1440" height={HORIZON} />
        </clipPath>
      </defs>

      <g clipPath="url(#skyClip)">
        <circle cx="720" cy={HORIZON} r="250" fill="url(#sunGlow)" />

        {/* Rays reach y=264 at the very top — inside the 220 crop line. */}
        <g className="ray-spin">
          <g className="ray-pulse" stroke={SUN} strokeWidth="4" strokeLinecap="round">
            {Array.from({ length: 15 }, (_, i) => {
              const a = Math.PI + (i / 14) * Math.PI;
              const outer = i % 2 === 0 ? 136 : 112;
              return (
                <line
                  key={i}
                  x1={720 + Math.cos(a) * 92}
                  y1={HORIZON + Math.sin(a) * 92}
                  x2={720 + Math.cos(a) * outer}
                  y2={HORIZON + Math.sin(a) * outer}
                />
              );
            })}
          </g>
        </g>

        {/* Sun: crown at y=324, safely below the crop line. */}
        <g className="sun-breathe">
          <circle cx="720" cy={HORIZON} r="76" fill={SUN} />
        </g>

        <Birds x={300} y={286} scale={1} delay={0} />
        <Birds x={1060} y={262} scale={0.8} delay={9000} />

        {/* Hills meeting the water. */}
        <path d={`M0 ${HORIZON} C 90 340 210 336 320 ${HORIZON} Z`} fill={HILL_FAR} opacity="0.5" />
        <path d={`M1140 ${HORIZON} C 1240 332 1350 338 1440 ${HORIZON} Z`} fill={HILL_FAR} opacity="0.5" />
        <path d={`M0 ${HORIZON} C 70 362 170 358 250 ${HORIZON} Z`} fill={HILL} opacity="0.65" />
        <path d={`M1210 ${HORIZON} C 1290 356 1380 360 1440 ${HORIZON} Z`} fill={HILL} opacity="0.65" />
      </g>

      {/* Sea. */}
      <rect x="0" y={HORIZON} width="1440" height={SHORE - HORIZON} fill={SEA} />
      <rect x="0" y={HORIZON + 40} width="1440" height={SHORE - HORIZON - 40} fill={SEA_DEEP} opacity="0.4" />

      {/* Sun's reflection — each band shimmers on its own delay. */}
      <g fill={SUN}>
        {[
          { cy: 408, rx: 74, ry: 6, o: 1, d: 0 },
          { cy: 422, rx: 54, ry: 5, o: 0.9, d: 400 },
          { cy: 435, rx: 40, ry: 4.5, o: 0.78, d: 800 },
          { cy: 447, rx: 26, ry: 4, o: 0.62, d: 1200 },
          { cy: 458, rx: 15, ry: 3.5, o: 0.46, d: 1600 },
        ].map((e, i) => (
          <g key={i} className="shimmer" style={{ animationDelay: `${e.d}ms` }}>
            <ellipse cx="720" cy={e.cy} rx={e.rx} ry={e.ry} opacity={e.o} />
          </g>
        ))}
      </g>

      {/* Wave marks. */}
      <g className="wave-drift" stroke={SAND} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.75">
        <path d="M70 424 q 18 -9 36 0 t 36 0" />
        <path d="M1210 418 q 18 -9 36 0 t 36 0" />
        <path d="M330 452 q 18 -9 36 0 t 36 0" />
        <path d="M1000 456 q 18 -9 36 0 t 36 0" />
        <path d="M180 462 q 16 -8 32 0 t 32 0" />
        <path d="M860 430 q 16 -8 32 0 t 32 0" />
      </g>

      {/* Two boats crossing on different periods. */}
      <g transform="translate(0 418)">
        <g className="boat-drift">
          <Boat scale={0.85} />
        </g>
      </g>
      <g transform="translate(0 444)">
        <g className="boat-drift-slow">
          <Boat scale={0.6} />
        </g>
      </g>

      {/* Shoreline + sand. */}
      <path
        d={`M0 ${SHORE} q 120 -18 240 0 t 240 0 t 240 0 t 240 0 t 240 0 t 240 0 V 620 H 0 Z`}
        fill={SAND}
      />

      {/* ---- village: back row, then front row, palms interleaved ---- */}
      <g>
        <House x={120} y={556} w={104} h={62} back windows={2} />
        <House x={250} y={550} w={86} h={54} back windows={2} />
        <House x={1200} y={552} w={96} h={58} back windows={2} />
        <House x={1330} y={558} w={110} h={64} back windows={2} />
        <House x={640} y={548} w={92} h={56} back windows={2} />
      </g>

      <Church x={1075} y={620} />

      <g>
        <House x={70} y={620} w={132} h={86} windows={2} glowDelay={0} />
        <House x={215} y={620} w={112} h={76} windows={2} glowDelay={1500} />
        <House x={352} y={620} w={96} h={68} windows={2} glowDelay={2800} />
        <House x={560} y={620} w={104} h={72} windows={2} glowDelay={900} />
        <House x={880} y={620} w={100} h={70} windows={2} glowDelay={2100} />
        <House x={1230} y={620} w={124} h={82} windows={2} glowDelay={600} />
        <House x={1380} y={620} w={110} h={74} windows={2} glowDelay={3300} />
      </g>

      {/* ---- beach layer ---- */}
      <Umbrella x={430} y={534} scale={1} />
      <Lounger x={452} y={540} scale={1} />
      <Umbrella x={690} y={546} scale={0.92} flip />
      <Lounger x={648} y={552} scale={0.92} flip />
      <Umbrella x={960} y={528} scale={0.86} />
      <Lounger x={982} y={534} scale={0.86} />

      <Walker x={520} y={520} scale={1} />
      <Walker x={800} y={532} scale={1.05} flip />
      <Walker x={1140} y={514} scale={0.9} />

      {/* Surfboards planted in the sand. */}
      <g transform="translate(1010 520)">
        <ellipse cx="0" cy="-30" rx="8" ry="32" fill={SAND} stroke={PALM_DARK} strokeWidth="2.5" transform="rotate(-10)" />
        <ellipse cx="20" cy="-28" rx="8" ry="30" fill={SUN} stroke={PALM_DARK} strokeWidth="2.5" transform="rotate(8 20 -28)" />
      </g>

      {/* Beach shack. */}
      <g transform="translate(760 492)">
        <path d="M-84 16 L 0 -22 L 84 16 Z" fill={PALM} stroke={PALM_DARK} strokeWidth="3" strokeLinejoin="round" />
        <rect x="-70" y="16" width="140" height="62" fill={SAND} stroke={PALM_DARK} strokeWidth="3" />
        <rect x="-54" y="30" width="72" height="34" fill={PALM_DARK} />
        <rect x="32" y="30" width="26" height="48" fill={PALM} stroke={PALM_DARK} strokeWidth="3" />
        <rect x="-60" y="-4" width="120" height="22" rx="4" fill={PINK} />
        <text
          x="0"
          y="12"
          textAnchor="middle"
          fill={SAND}
          fontSize="13"
          fontFamily="var(--font-victor-mono), monospace"
          letterSpacing="1.2"
        >
          GOA BEACH
        </text>
      </g>

      {/* Vespa putters along the sand. */}
      <g transform="translate(0 566)">
        <g className="vespa-pass">
          <Vespa />
        </g>
      </g>

      {/* ---- foreground palms; bases sit low so crowns clear the rooftops ---- */}
      <Palm x={150} y={600} scale={1.12} delay={0} />
      <Palm x={300} y={618} scale={0.9} flip delay={900} />
      <Palm x={470} y={606} scale={1.02} delay={1800} />
      <Palm x={620} y={620} scale={0.82} flip delay={600} />
      <Palm x={905} y={612} scale={0.95} delay={2400} />
      <Palm x={1120} y={620} scale={0.86} flip delay={1200} />
      <Palm x={1290} y={604} scale={1.08} delay={300} />
      <Palm x={1420} y={618} scale={0.92} flip delay={2100} />
    </svg>
  );
}
