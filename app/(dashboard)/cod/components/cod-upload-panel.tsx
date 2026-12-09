"use client";

import { Info } from "lucide-react";

import { useCodExtraction } from "../hooks/use-cod-extraction";
import { CodExtractionCard } from "./cod-extraction-card";
import { FileDropzone } from "@/components/file-dropzone";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CodUploadPanel() {
  const { file, setFile, fallbackNik, setFallbackNik, pending, result, handleSubmit } =
    useCodExtraction();

  return (
    <div className="flex flex-col gap-5">
      <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-1.5">
          <Label id="cod-pdf-label" htmlFor="cod-pdf">
            File PDF
          </Label>
          <FileDropzone
            inputId="cod-pdf"
            accept=".pdf,application/pdf"
            file={file}
            onFile={setFile}
            helper="Format .pdf · maks. 10 halaman · 20 MB"
            describedBy="cod-pdf-label"
            disabled={pending}
          />
        </div>

        <div className="flex max-w-xl flex-col gap-1.5">
          <Label htmlFor="cod-nik">NIK Karyawan (cadangan)</Label>
          <Input
            id="cod-nik"
            value={fallbackNik}
            onChange={(event) => setFallbackNik(event.target.value)}
          />
          <p className="text-[13px] text-muted-foreground">
            Dipakai hanya jika NIK pada PDF tidak cocok dengan karyawan mana pun.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={pending} disabled={file === null}>
            {pending ? "Mengekstrak…" : "Ekstrak"}
          </Button>
          <p className="note-info max-w-[42ch] flex-1">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand-600" strokeWidth={1.75} />
            Satu PDF diproses jadi satu catatan COD.
          </p>
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {pending ? "Membaca PDF…" : ""}
        </p>
      </form>

      {result !== null && !result.ok ? <Notice>{result.message}</Notice> : null}

      {result !== null && result.ok ? <CodExtractionCard result={result.result} /> : null}
    </div>
  );
}
