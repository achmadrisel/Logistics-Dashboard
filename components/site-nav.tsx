"use client";

import {
  ChartColumn,
  FileSpreadsheet,
  NotebookPen,
  ScanText,
  Search,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

type NavHref = "/dashboard" | "/import" | "/cod" | "/cod-records" | "/summary";

type NavLink = {
  href: NavHref;
  label: string;
  icon: LucideIcon;
};

const LINKS: NavLink[] = [
  { href: "/dashboard", label: "Pencarian karyawan", icon: Search },
  { href: "/import", label: "Impor XLSX", icon: FileSpreadsheet },
  { href: "/cod", label: "Ekstraksi COD", icon: ScanText },
  { href: "/cod-records", label: "Catatan COD", icon: NotebookPen },
  { href: "/summary", label: "Ringkasan COD", icon: ChartColumn },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigasi utama">
      <p className="px-5 pt-4 pb-2 text-xs font-semibold tracking-[0.08em] text-gray-500 uppercase">
        Dashboard Karyawan
      </p>
      <ul className="flex flex-col">
        {LINKS.map((link) => {
          const active = isActive(pathname, link.href);
          const Icon = link.icon;
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "mx-2 my-0.5 flex h-10 items-center gap-3 rounded-sm px-3 text-sm transition-[background-color,color] duration-150 ease-out focus-visible:shadow-focus focus-visible:outline-none",
                  active
                    ? "bg-brand-50 font-semibold text-primary"
                    : "font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-900",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "size-[18px] shrink-0",
                    active ? "text-primary" : "text-gray-500",
                  )}
                  strokeWidth={1.75}
                />
                <span className="truncate">{link.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
