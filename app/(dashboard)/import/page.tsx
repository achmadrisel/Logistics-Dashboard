import type { Metadata } from "next";

import { ImportPanel } from "./components/import-panel";
import { Panel } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Impor XLSX",
};

export default function ImportPage() {
  return (
    <Panel title="Impor XLSX" description="Unggah file XLSX lalu tinjau ringkasan impor.">
      <ImportPanel />
    </Panel>
  );
}
