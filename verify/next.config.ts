import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The repo root has its own lockfile (asset-prep tooling), so pin the workspace
  // root to this app or Turbopack picks the wrong directory.
  turbopack: { root: __dirname },
  // The officially-recommended fix for @vercel/og's "Input buffer contains unsupported
  // image format" (sharp resolving to a bundled build without librsvg). Verified this does
  // NOT change the failure mode in this local Windows + Turbopack dev sandbox — with and
  // without this flag, and with and without a clean .next cache, the error is byte-for-byte
  // identical, and a standalone `node -e` script using the exact same install decodes the
  // exact same SVG successfully. That rules out package config as the cause here; it points
  // at something specific to this environment's native-module execution context (Windows +
  // Turbopack's dev-server process), not at the flag itself. Keeping it anyway since it's
  // harmless and is the documented correct setting for Vercel's actual (Linux) runtime,
  // where this bundling failure mode is real. The opengraph-image route has a three-tier
  // fallback (see its own comments) so this route returns 200 regardless of the outcome here.
  serverExternalPackages: ["sharp"],
};

export default nextConfig;
