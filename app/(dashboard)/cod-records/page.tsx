import type { Metadata } from "next";
import { Suspense } from "react";

import { CodRecordList } from "./components/cod-record-list";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Catatan COD · Dashboard Karyawan",
};

export default function CodRecordsPage() {
  return (
    <section className="flex flex-col gap-5 rounded-xl border border-border/60 p-6">
      <PageHeader
        title="Catatan COD"
        description="Semua baris COD beserta karyawannya. Saring berdasarkan nama atau NIK, dan klasifikasikan per kota/kabupaten dari drop point tiap kasus."
      />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Memuat catatan COD…</p>}>
        <CodRecordList />
      </Suspense>
    </section>
  );
}
