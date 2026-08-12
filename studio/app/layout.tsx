import type { Metadata } from "next";
import { imbue, victorMono, archivoBlack } from "./fonts";
import "./globals.css";

// Without a metadataBase, og:image resolves against http://localhost:3000 and every shared
// link previews broken. SITE_URL wins; otherwise fall back to the URL Vercel injects so a
// default deploy still works with no configuration.
const siteUrl =
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined);

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: "HH Goa 2026 — Builder ID Studio",
  description:
    "Upload a photo, get a branded Hacker House Goa 2026 Builder ID. Download it, share it, verify it. #FrameInGoa",
  openGraph: {
    title: "HH Goa 2026 — Builder ID Studio",
    description: "Make your Hacker House Goa 2026 Builder ID in seconds. #FrameInGoa",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${imbue.variable} ${victorMono.variable} ${archivoBlack.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
