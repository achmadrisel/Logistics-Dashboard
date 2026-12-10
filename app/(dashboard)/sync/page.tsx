import type { Metadata } from "next";

import { SyncPanel } from "./components/sync-panel";
import { Panel } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Sinkronisasi · Dashboard Karyawan",
};

export default function SyncPage() {
  return (
    <Panel
      title="Sinkronisasi Data Karyawan"
      description="Tarik data karyawan terbaru dari API master."
    >
      <SyncPanel />
    </Panel>
  );
}
