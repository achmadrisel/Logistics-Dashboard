import type { Metadata } from "next";
import Link from "next/link";

import { CodSummaryCards } from "./components/cod-summary-cards";
import { CodSyncControl } from "./components/cod-sync-control";
import { Notice } from "@/components/notice";
import { Panel } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { getCodSummary } from "@/services/cod/queries";
import type { CodSummary } from "@/types/api";

export const metadata: Metadata = {
  title: "Ringkasan COD",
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
    <Panel
      title="Ringkasan COD"
      description="Akumulasi seluruh catatan COD: sisa tanggungan, total pembayaran, porsi masing-masing, serta jumlah kasus gagal dan diproses."
    >
      <div className="flex flex-col gap-5">
        <CodSyncControl />
        {summary === null ? (
          <div className="flex flex-col items-start gap-3">
            <Notice>Gagal memuat ringkasan COD. Periksa koneksi basis data, lalu muat ulang.</Notice>
            <Button asChild variant="outline">
              <Link href="/summary">Muat ulang ringkasan</Link>
            </Button>
          </div>
        ) : (
          <CodSummaryCards summary={summary} />
        )}
      </div>
    </Panel>
  );
}
