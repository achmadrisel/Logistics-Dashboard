"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";

const LINKS = [
  { href: "/dashboard", label: "Pencarian karyawan" },
  { href: "/import", label: "Impor XLSX" },
  { href: "/cod", label: "Ekstraksi COD" },
  { href: "/cod-records", label: "Catatan COD" },
  { href: "/summary", label: "Ringkasan COD" },
] as const;

export function SiteNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigasi utama">
      <ul className="flex flex-wrap gap-2">
        {LINKS.map((link) => {
          const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <li key={link.href}>
              <Button
                asChild
                size="sm"
                variant={active ? "default" : "outline"}
                className="rounded-full px-3.5"
              >
                <Link href={link.href} aria-current={active ? "page" : undefined}>
                  {link.label}
                </Link>
              </Button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
