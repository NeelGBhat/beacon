"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "New research", match: (p: string) => p === "/" || p.startsWith("/research") || p.startsWith("/sample") },
  { href: "/library", label: "Library", match: (p: string) => p.startsWith("/library") || p.startsWith("/brief") },
  { href: "/scheduled", label: "Scheduled", match: (p: string) => p.startsWith("/scheduled") },
  { href: "/preferences", label: "Preferences", match: (p: string) => p.startsWith("/preferences") },
];

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  return (
    <header className="site-header">
      <Link className="wordmark" href="/" aria-label="Horizon home">
        <span className="wordmark-mark" aria-hidden="true">H</span>
        <span>Horizon</span>
      </Link>
      <nav aria-label="Primary">
        <ul className="site-nav">
          {NAV.map((item) => {
            const active = item.match(pathname);
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={active ? "page" : undefined}>{item.label}</Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
