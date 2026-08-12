import type { Metadata, Viewport } from "next";
import { Imbue, Victor_Mono } from "next/font/google";
import "./globals.css";

const imbue = Imbue({
  variable: "--font-imbue",
  subsets: ["latin"],
});

const victorMono = Victor_Mono({
  variable: "--font-victor-mono",
  subsets: ["latin"],
});

// Without a metadataBase, og:image resolves against http://localhost:3000 and every shared
// verify link previews broken. SITE_URL wins; otherwise fall back to the URL Vercel injects
// so a default deploy still works with no configuration.
const siteUrl =
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined);

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: "Verify — HH Goa 2026",
  description:
    "Check a Hacker House Goa 2026 Builder ID. Every card carries a signed QR code — scan it or paste the link.",
};

export const viewport: Viewport = {
  themeColor: "#06571E",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${imbue.variable} ${victorMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
