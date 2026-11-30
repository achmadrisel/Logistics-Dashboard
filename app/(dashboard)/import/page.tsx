import type { Metadata } from "next";

import { ImportPanel } from "./components/import-panel";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Impor XLSX · Dashboard Karyawan",
};

export default function ImportPage() {
  return (
    <section className="flex flex-col gap-5 rounded-xl border border-border/60 p-6">
      <PageHeader title="Impor XLSX" description="Unggah file XLSX lalu tinjau ringkasan impor." />
      <ImportPanel />
    </section>
  );
}
