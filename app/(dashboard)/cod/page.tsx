import type { Metadata } from "next";

import { CodUploadPanel } from "./components/cod-upload-panel";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "Ekstraksi COD · Dashboard Karyawan",
};

export default function CodExtractionPage() {
  return (
    <section className="flex flex-col gap-5 rounded-xl border border-border/60 p-6">
      <PageHeader
        title="Ekstraksi COD"
        description="Unggah satu PDF BERITA ACARA hasil pindai. Halaman dibaca model visi, lalu dicatat sebagai satu baris COD untuk karyawan yang tertulis di dokumen."
      />
      <CodUploadPanel />
    </section>
  );
}
