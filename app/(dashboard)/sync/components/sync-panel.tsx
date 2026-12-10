"use client";

import { useEmployeeSync } from "../hooks/use-employee-sync";
import { SyncSummaryCard } from "./sync-summary";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";

export function SyncPanel() {
  const { pending, result, sync } = useEmployeeSync();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <p className="max-w-[70ch] text-[15px] leading-[1.6] text-gray-700">
          Menarik data karyawan dan site dari API master. Data lokal akan diperbarui mengikuti sumber;
          data yang tidak ada di API tidak dihapus.
        </p>
        <div>
          <Button type="button" onClick={sync} disabled={pending}>
            {pending ? "Menyinkronkan…" : "Sinkronkan sekarang"}
          </Button>
        </div>
      </div>

      <p className="min-h-5 text-[13px] text-muted-foreground" role="status" aria-live="polite">
        {pending ? "Menarik data dari API master…" : ""}
      </p>

      {result !== null && !result.ok ? <Notice>{result.message}</Notice> : null}

      {result !== null && result.ok ? <SyncSummaryCard summary={result.summary} /> : null}
    </div>
  );
}
