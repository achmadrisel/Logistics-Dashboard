"use client";

import { useCodExtraction } from "../hooks/use-cod-extraction";
import { CodExtractionCard } from "./cod-extraction-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function CodUploadPanel() {
  const { file, setFile, fallbackNik, setFallbackNik, pending, result, handleSubmit } =
    useCodExtraction();

  return (
    <div className="flex flex-col gap-1">
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cod-pdf">File PDF</Label>
          <Input
            id="cod-pdf"
            type="file"
            accept=".pdf,application/pdf"
            className="h-auto py-1.5"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
          <p className="text-xs leading-relaxed break-words text-muted-foreground">
            {file?.name ?? "Belum ada file dipilih"}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Satu PDF, maksimal 10 halaman dan 20 MB.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cod-nik">NIK Karyawan (cadangan)</Label>
          <Input
            id="cod-nik"
            value={fallbackNik}
            onChange={(event) => setFallbackNik(event.target.value)}
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Dipakai hanya jika NIK pada PDF tidak cocok dengan karyawan mana pun.
          </p>
        </div>

        <div className="mt-2 flex gap-2">
          <Button type="submit" size="lg" className="h-10 px-5" disabled={file === null || pending}>
            {pending ? "Mengekstrak…" : "Ekstrak"}
          </Button>
        </div>
      </form>

      <p className="mt-3 min-h-6 text-sm text-muted-foreground" role="status" aria-live="polite">
        {pending ? "Membaca PDF…" : ""}
      </p>

      {result !== null && !result.ok ? (
        <div
          className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm leading-relaxed break-words text-destructive"
          role="alert"
        >
          {result.message}
        </div>
      ) : null}

      {result !== null && result.ok ? <CodExtractionCard result={result.result} /> : null}
    </div>
  );
}
