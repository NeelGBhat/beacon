"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icon";

const NAV: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { href: "/", label: "New research", icon: "compose", match: (p) => p === "/" || p.startsWith("/research") || p.startsWith("/sample") },
  { href: "/library", label: "Library", icon: "library", match: (p) => p.startsWith("/library") || p.startsWith("/brief") },
  { href: "/scheduled", label: "Scheduled", icon: "schedule", match: (p) => p.startsWith("/scheduled") },
  { href: "/preferences", label: "Preferences", icon: "preferences", match: (p) => p.startsWith("/preferences") },
];

/** The Horizon mark: a sun resting on the horizon line. */
export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="mark">
      <path d="M5.5 15a6.5 6.5 0 0 1 13 0z" fill="currentColor" />
      <path d="M2.5 17.75h19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function SiteHeader() {
  const pathname = usePathname() ?? "/";
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="wordmark" href="/" aria-label="Horizon home">
          <Mark />
          <span>Horizon</span>
        </Link>
        <nav aria-label="Primary" className="site-nav-wrap">
          <ul className="site-nav">
            {NAV.map((item) => {
              const active = item.match(pathname);
              return (
                <li key={item.href}>
                  <Link href={item.href} aria-current={active ? "page" : undefined}>
                    <Icon name={item.icon} size={22} className="tab-icon" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
