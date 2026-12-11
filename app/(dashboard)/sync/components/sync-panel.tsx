"use client";

import { useEmployeeSync } from "../hooks/use-employee-sync";
import { SyncSummaryCard } from "./sync-summary";
import { Button } from "@/components/ui/button";

export function SyncPanel() {
  const { pending, result, sync } = useEmployeeSync();

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-col gap-3">
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
          Menarik data karyawan dan site dari API master. Data lokal akan diperbarui mengikuti sumber;
          data yang tidak ada di API tidak dihapus.
        </p>
        <div className="mt-1">
          <Button type="button" size="lg" className="h-10 px-5" onClick={sync} disabled={pending}>
            {pending ? "Menyinkronkan…" : "Sinkronkan sekarang"}
          </Button>
        </div>
      </div>

      <p className="mt-3 min-h-6 text-sm text-muted-foreground" role="status" aria-live="polite">
        {pending ? "Menarik data dari API master…" : ""}
      </p>

      {result !== null && !result.ok ? (
        <div
          className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed break-words text-destructive"
          role="alert"
        >
          {result.message}
        </div>
      ) : null}

      {result !== null && result.ok ? <SyncSummaryCard summary={result.summary} /> : null}
    </div>
  );
}
