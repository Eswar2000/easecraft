import type { Metadata } from "next";
import localFont from "next/font/local";
import { defaultMotionTokens } from "easecraft-tokens";
import type { CSSProperties, ReactNode } from "react";

import "./fonts/fallbacks.css";
import "./design-system/tokens.css";
import "./globals.css";
import "./design-system/patterns.css";
import { themeScript } from "./theme/theme";

// Self-hosted, so builds need no network. Sources and licenses are in fonts/README.md.
const display = localFont({
  adjustFontFallback: false,
  fallback: ["display-fallback"],
  src: "./fonts/bricolage-grotesque.woff2",
  variable: "--font-bricolage",
  weight: "200 800",
});
const body = localFont({
  adjustFontFallback: false,
  fallback: ["body-fallback"],
  src: "./fonts/easecraft-docs-sans.woff2",
  variable: "--font-source-sans",
  weight: "200 900",
});
const mono = localFont({
  adjustFontFallback: false,
  fallback: ["mono-fallback"],
  src: [
    { path: "./fonts/easecraft-docs-mono-400.woff2", weight: "400" },
    { path: "./fonts/easecraft-docs-mono-500.woff2", weight: "500" },
  ],
  variable: "--font-plex-mono",
});

// Documentation transitions run on the published motion tokens, not a second set of timings.
const motionProperties = {
  "--duration-fast": `${defaultMotionTokens.duration.fast.toString()}ms`,
  "--duration-instant": `${defaultMotionTokens.duration.instant.toString()}ms`,
} as CSSProperties;

export const metadata: Metadata = {
  title: "Easecraft | Component Explorer",
  description: "Accessible motion primitives and animated React components.",
};

type RootLayoutProps = Readonly<{
  children: ReactNode;
}>;

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable}`}
      style={motionProperties}
      // The script below adds the theme's attributes before React starts.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
