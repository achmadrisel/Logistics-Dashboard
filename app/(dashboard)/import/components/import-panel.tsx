"use client";

import { useWorkbookImport } from "../hooks/use-workbook-import";
import { ImportSummaryCard } from "./import-summary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ImportPanel() {
  const { file, setFile, pending, result, handleSubmit } = useWorkbookImport();

  return (
    <div className="flex flex-col gap-1">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="workbook">File XLSX</Label>
          <Input
            id="workbook"
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="h-auto py-1.5"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
          <p className="text-xs leading-relaxed break-words text-muted-foreground">
            {file?.name ?? "Belum ada file dipilih"}
          </p>
        </div>
        <div className="mt-2 flex gap-2">
          <Button type="submit" size="lg" className="h-10 px-5" disabled={file === null || pending}>
            {pending ? "Mengimpor…" : "Impor"}
          </Button>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Impor file master (±10 MB) bisa memakan waktu sampai 30 detik.
        </p>
      </form>

      <p className="mt-3 min-h-6 text-sm text-muted-foreground" role="status" aria-live="polite">
        {pending ? "Mengimpor file…" : ""}
      </p>

      {result !== null && !result.ok ? (
        <div
          className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed break-words text-destructive"
          role="alert"
        >
          {result.message}
        </div>
      ) : null}

      {result !== null && result.ok ? <ImportSummaryCard summary={result.summary} /> : null}
    </div>
  );
}
