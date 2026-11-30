"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import styles from "../dashboard.module.css";

const LINKS = [
  { href: "/", label: "Pencarian karyawan" },
  { href: "/import", label: "Impor XLSX" },
] as const;

export function SiteNav() {
  const pathname = usePathname();

  return (
    <nav className={styles.nav} aria-label="Navigasi utama">
      <ul className={styles.navList}>
        {LINKS.map((link) => {
          const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                className={active ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
