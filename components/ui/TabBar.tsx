"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { WxGlyph } from "./icons";

const TABS = [
  { href: "/", label: "Hoy", icon: <WxGlyph kind="sun" size={22} /> },
  {
    href: "/closet", label: "Clóset",
    icon: <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.4a2.1 2.1 0 1 1 2.1 2.1c-1.2 0-2.1.9-2.1 2v1.1" /><path d="M12 11.5 3.7 17.3a1 1 0 0 0 .6 1.8h15.4a1 1 0 0 0 .6-1.8L12 11.5z" /></svg>,
  },
  {
    href: "/plan", label: "Plan",
    icon: <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="2" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></svg>,
  },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Principal">
      {TABS.map((t) => {
        const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className="tab" aria-current={active ? "page" : undefined}>
            {t.icon}
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
