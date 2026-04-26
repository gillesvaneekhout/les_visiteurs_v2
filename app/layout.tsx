import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/providers";
import "./globals.css";

/**
 * Telefon (display) — quotes, headlines, sceau text. Used as `font-display` in Tailwind.
 * Three weights from the design bundle: Medium 500, Bold 700, Black 900.
 */
const telefon = localFont({
  src: [
    { path: "./fonts/Telefon-Medium.otf", weight: "500", style: "normal" },
    { path: "./fonts/Telefon-Bold.otf", weight: "700", style: "normal" },
    { path: "./fonts/Telefon-Black.otf", weight: "900", style: "normal" },
  ],
  variable: "--font-display",
  display: "swap",
});

/**
 * Figtree (UI) — buttons, labels, body. Used as `font-ui` in Tailwind.
 * Five weights from the design bundle: 400/500/600/700/900.
 */
const figtree = localFont({
  src: [
    { path: "./fonts/Figtree-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Figtree-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/Figtree-SemiBold.ttf", weight: "600", style: "normal" },
    { path: "./fonts/Figtree-Bold.ttf", weight: "700", style: "normal" },
    { path: "./fonts/Figtree-Black.ttf", weight: "900", style: "normal" },
  ],
  variable: "--font-ui",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Le Grimoire de Montmirail",
  description: "Apprends Les Visiteurs par cœur, mortecouille.",
  applicationName: "Le Grimoire de Montmirail",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Grimoire",
  },
  formatDetection: { telephone: false },
  // manifest + icons are auto-wired by app/manifest.ts, app/icon.tsx, app/apple-icon.tsx
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#14100B", // matches --gr-coal so iOS status bar blends in
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // App is French-only forever. It's the joke.
  return (
    <html lang="fr" className={`${telefon.variable} ${figtree.variable}`}>
      <body className="tx-night min-h-dvh font-ui antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
