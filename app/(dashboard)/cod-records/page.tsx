import type { Metadata } from "next";
import { Suspense } from "react";

import { CodRecordList } from "./components/cod-record-list";
import { Panel } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Catatan COD",
};

export default function CodRecordsPage() {
  return (
    <Panel
      title="Catatan COD"
      description="Semua baris COD beserta karyawannya. Saring berdasarkan nama atau NIK, dan klasifikasikan per kota/kabupaten dari drop point tiap kasus."
    >
      <Suspense
        fallback={
          <p role="status" className="text-[13px] text-muted-foreground">
            Memuat catatan COD…
          </p>
        }
      >
        <CodRecordList />
      </Suspense>
    </Panel>
  );
}
