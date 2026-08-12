import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The repo root has its own lockfile (asset-prep tooling), so pin the workspace
  // root to this app or Turbopack picks the wrong directory.
  turbopack: { root: __dirname },
  // sharp is a native module. Bundled, it resolves to a build without librsvg, and
  // @vercel/og (which rasterises satori's SVG through sharp when it can import it)
  // then fails every OG image with "unsupported image format". Loading it externally
  // gives the real libvips build back.
  serverExternalPackages: ["sharp"],
};

export default nextConfig;
