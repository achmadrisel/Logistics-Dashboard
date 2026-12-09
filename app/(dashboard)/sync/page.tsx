import type { Metadata } from "next";

import { SyncPanel } from "./components/sync-panel";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Sinkronisasi · Dashboard Karyawan",
};

export default function SyncPage() {
  return (
    <section className="flex flex-col gap-5 rounded-xl border border-border/60 p-6">
      <PageHeader
        title="Sinkronisasi Data Karyawan"
        description="Tarik data karyawan terbaru dari API master."
      />
      <SyncPanel />
    </section>
  );
}
