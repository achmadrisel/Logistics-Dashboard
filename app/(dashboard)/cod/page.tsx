import type { Metadata } from "next";

import { CodUploadPanel } from "./components/cod-upload-panel";
import { Panel } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Ekstraksi COD",
};

export default function CodExtractionPage() {
  return (
    <Panel
      title="Ekstraksi COD"
      description="Unggah satu PDF BERITA ACARA hasil pindai. Model visi membaca halaman, lalu dicatat sebagai satu baris COD untuk karyawan yang tertulis di dokumen."
    >
      <CodUploadPanel />
    </Panel>
  );
}
