import type { Metadata } from "next";

import { CodRecordDetailPanel } from "./components/cod-record-detail-panel";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Catatan COD · Dashboard Karyawan",
};

export default async function CodRecordPage(props: PageProps<"/cod-records/[id]">) {
  const { id } = await props.params;

  return (
    <section className="flex flex-col gap-5 rounded-xl border border-border/60 p-6">
      <PageHeader
        title="Catatan COD"
        description="Rincian satu baris COD. Perbarui sisa tagihan; status mengikuti otomatis."
      />
      <CodRecordDetailPanel id={id} />
    </section>
  );
}
