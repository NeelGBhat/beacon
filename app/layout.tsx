import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SiteHeader } from "@/components/shared/SiteHeader";
import "./globals.css";

// Self-hosted OFL faces shared with the Wildborn brand. Cal Sans is a Latin subset with opsz and wght axes.
const display = localFont({
  src: "./fonts/CalSans.woff2",
  variable: "--font-display",
  weight: "400 700",
  display: "swap",
  fallback: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
});
const text = localFont({
  src: "./fonts/inter-latin-wght-normal.woff2",
  variable: "--font-text",
  weight: "100 900",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});

export const metadata: Metadata = {
  title: { default: "Horizon · Product research briefs", template: "%s · Horizon" },
  description: "Turn product questions into clear, evidence-backed decisions.",
};

export const viewport: Viewport = { themeColor: "#0a0b0c", colorScheme: "dark", viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <SiteHeader />
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="site-footer">
          <p>Horizon is an academic prototype. Briefs summarize public sources and should be checked before decisions are made.</p>
        </footer>
      </body>
    </html>
  );
}
