import type { Metadata } from "next";

import { CodSummaryCards } from "./components/cod-summary-cards";
import { PageHeader } from "@/components/page-header";
import { getCodSummary } from "@/services/cod/queries";
import type { CodSummary } from "@/types/api";

export const metadata: Metadata = {
  title: "Ringkasan COD · Dashboard Karyawan",
};

export const dynamic = "force-dynamic";

export default async function SummaryPage() {
  let summary: CodSummary | null = null;
  try {
    summary = await getCodSummary();
  } catch (error) {
    console.error(error);
  }

  return (
    <section className="flex flex-col gap-5 rounded-xl border border-border/60 p-6">
      <PageHeader
        title="Ringkasan COD"
        description="Akumulasi seluruh catatan COD: sisa tanggungan, total pembayaran, porsi masing-masing, serta jumlah kasus lost dan process."
      />
      {summary === null ? (
        <div
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed break-words text-destructive"
          role="alert"
        >
          Gagal memuat ringkasan COD. Periksa koneksi basis data lalu muat ulang.
        </div>
      ) : (
        <CodSummaryCards summary={summary} />
      )}
    </section>
  );
}
