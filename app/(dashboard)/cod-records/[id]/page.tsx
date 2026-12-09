import type { Metadata } from "next";

import { CodRecordDetailPanel } from "./components/cod-record-detail-panel";
import { Panel } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Catatan COD",
};

export default async function CodRecordPage(props: PageProps<"/cod-records/[id]">) {
  const { id } = await props.params;

  return (
    <Panel
      title="Catatan COD"
      description="Rincian satu baris COD. Perbarui sisa tagihan; status mengikuti otomatis."
    >
      <CodRecordDetailPanel id={id} />
    </Panel>
  );
}
