import { SiteNav } from "@/components/site-nav";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 pt-12 pb-16">
      <header className="mb-8 flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Dashboard Karyawan
        </p>
        <SiteNav />
      </header>
      <main className="grid gap-6">{children}</main>
    </div>
  );
}
