"use client";

import { Info } from "lucide-react";

import { useWorkbookImport } from "../hooks/use-workbook-import";
import { ImportSummaryCard } from "./import-summary";
import { FileDropzone } from "@/components/file-dropzone";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const ACCEPT =
  ".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export function ImportPanel() {
  const { file, setFile, pending, result, handleSubmit } = useWorkbookImport();

  return (
    <div className="flex flex-col gap-5">
      <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-1.5">
          <Label id="workbook-label" htmlFor="workbook">
            File XLSX
          </Label>
          <FileDropzone
            inputId="workbook"
            accept={ACCEPT}
            file={file}
            onFile={setFile}
            helper="Format .xlsx · maks. 10 MB"
            describedBy="workbook-label"
            disabled={pending}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={pending} disabled={file === null}>
            {pending ? "Mengimpor…" : "Impor"}
          </Button>
          <p className="note-info max-w-[42ch] flex-1">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-600" strokeWidth={1.75} />
            Impor file master (±10 MB) bisa memakan waktu sampai 30 detik.
          </p>
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {pending ? "Mengimpor file…" : ""}
        </p>
      </form>

      {result !== null && !result.ok ? <Notice>{result.message}</Notice> : null}

      {result !== null && result.ok ? (
        <div className="flex flex-col gap-4">
          <Notice tone="success" title="Impor berhasil">
            {`${result.summary.rowsRead.toLocaleString("id-ID")} baris dibaca, ${(result.summary.skippedExisting + result.summary.skippedUnmatched).toLocaleString("id-ID")} baris dilewati.`}
          </Notice>
          <ImportSummaryCard summary={result.summary} />
        </div>
      ) : null}
    </div>
  );
}
