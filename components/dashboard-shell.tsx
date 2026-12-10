"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { ShelLogo } from "@/components/shel-logo";
import { SiteNav } from "@/components/site-nav";

function SidebarContent({
  onNavigate,
  onClose,
}: {
  onNavigate?: () => void;
  onClose?: () => void;
}) {
  return (
    <>
      <div className="flex h-[72px] shrink-0 items-center justify-between border-b border-gray-100 px-5">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="rounded-sm focus-visible:shadow-focus focus-visible:outline-none"
        >
          <ShelLogo />
        </Link>
        {onClose === undefined ? null : (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu navigasi"
            className="grid size-9 place-items-center rounded-sm text-gray-500 transition-colors duration-150 hover:bg-gray-100 hover:text-gray-900 focus-visible:shadow-focus focus-visible:outline-none"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto py-2">
        <SiteNav onNavigate={onNavigate} />
      </div>

      <div className="shrink-0 border-t border-border px-5 py-4">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-gray-500 uppercase">
          Perusahaan
        </p>
        <p className="mt-1 text-[13px] leading-5 font-medium text-gray-700">
          PT Shelter Indonesia Gemilang
        </p>
      </div>
    </>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerOpen(false);
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  return (
    <div className="flex min-h-svh flex-col bg-page lg:flex-row">
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Lewati ke konten utama
      </a>

      {/* Sidebar tetap untuk desktop (>= 1024px) */}
      <aside className="hidden border-r border-border bg-card lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:flex lg:w-[248px] lg:flex-col">
        <SidebarContent />
      </aside>

      {/* Bar atas tipis 56px untuk layar < 1024px */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-card px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Buka menu navigasi"
          aria-expanded={drawerOpen}
          aria-controls="mobile-nav-drawer"
          className="grid size-9 place-items-center rounded-sm text-gray-700 transition-colors duration-150 hover:bg-gray-100 hover:text-gray-900 focus-visible:shadow-focus focus-visible:outline-none"
        >
          <Menu aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </button>
        <Link
          href="/dashboard"
          className="rounded-sm focus-visible:shadow-focus focus-visible:outline-none"
        >
          <ShelLogo />
        </Link>
      </header>

      {/* Drawer navigasi untuk layar < 1024px */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-gray-900/30"
          />
          <aside
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigasi"
            className="fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-border bg-card"
          >
            <SidebarContent
              onNavigate={() => setDrawerOpen(false)}
              onClose={() => setDrawerOpen(false)}
            />
          </aside>
        </div>
      ) : null}

      {/* Area konten rata kiri, maks 960px */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:pl-[248px]">
        <main
          id="konten-utama"
          className="mr-auto w-full max-w-[960px] flex-1 px-4 py-6 md:p-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
